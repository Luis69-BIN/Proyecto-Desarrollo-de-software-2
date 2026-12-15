# Reporte — Pruebas de Rendimiento y Estrés (K6)

- **Proyecto:** Reservas Choquequirao — v2.0
- **Fecha:** 2026-12-01
- **Herramienta:** Grafana K6 (CLI)
- **Alcance:** entorno local (`localhost`)

---

## 1. Resumen ejecutivo

Se implementó la batería de pruebas de rendimiento y estrés con **K6** para el
backend `Reservas Choquequirao API` (Spring Boot 3.5 / Java 21), con el objetivo de
validar la capacidad de respuesta del API bajo condiciones normales (smoke, load) y
de tensión progresiva (stress) antes de considerar el despliegue.

| Perfil | Escenario | Estado |
|---|---|---|
| **Smoke** | Sanoamiento rápido post-despliegue | ✅ Implementado (`k6/smoke/smoke.js`) |
| **Load** | Carga sostenida (5 VUs) sobre listado de reservas | ✅ Implementado (`k6/load/load.js`) |
| **Stress** | Tensión progresiva (10 → 50 VUs) sobre disponibilidad | ✅ Implementado (`k6/stress/stress.js`) |

El reporte de este documento corresponde al **entorno local**, donde se ejecutan los
scripts contra el stack real (`mariadb`, `keycloak`, `backend`) levantado con Docker
Compose.

---

## 2. Objetivos

1. Verificar que el flujo crítico autenticado (`auth -> API -> respuesta`) funciona en
   condiciones normales.
2. Medir el comportamiento del backend bajo carga sostenida.
3. Detectar el punto de quiebre o degradación bajo estrés.

## 3. Alcance

- Backend: endpoints de lectura con autenticación Bearer JWT (Keycloak).
- Frontend: no aplica directamente (la SPA consume el API; los tests validan el
  servidor).
- No se incluyen pruebas de concurrencia de escritura destructivas; los scripts K6
  utilizan **solo operaciones de lectura** para no alterar datos de la base local.

## 4. Entorno de pruebas (local)

| Recurso | Valor |
|---|---|
| Backend API | `http://localhost:8080/api` |
| Keycloak | `http://localhost:8081` |
| Realm | `choquequirao` |
| Cliente OAuth (tests) | `choquequirao-frontend` (public client con `directAccessGrantsEnabled: true`) |
| Usuario de pruebas | `admin` / `Admin123*` (rol `ADMIN`) |
| Base de datos | MariaDB 11.8 (`localhost:3307`) — esquema `choquequirao` |
| Herramienta | K6 CLI |

### 4.1 Levantar el entorno local

```bash
docker compose up -d --build
# o, solo los servicios necesarios para la API:
docker compose up -d mariadb keycloak backend
docker compose ps   # esperar healthchecks UP/healthy
```

## 5. Arquitectura de las pruebas

```text
k6/
├── helpers/
│   └── auth.js        # token Bearer (Resource Owner Password Credentials) + cabeceras
├── smoke/
│   └── smoke.js       # 1 VU / 1 iteración — sanoamiento
├── load/
│   └── load.js        # ramp-up 5 VUs — carga sostenida
└── stress/
    └── stress.js      # ramp-up 10 -> 30 -> 50 VUs — tensión
```

### 5.1 Helper de autenticación (`k6/helpers/auth.js`)

K6 no soporta nativamente JWT en headers fijos, por lo que se implementa un helper que:

1. Hace `POST {KEYCLOAK_URL}/realms/{REALM}/protocol/openid-connect/token` con
   `grant_type=password&client_id=choquequirao-frontend&username=admin&password=...&scope=openid`.
2. Extrae `access_token`.
3. Devuelve headers `Authorization: Bearer <token>` y `Content-Type: application/json`.

Variables de entorno soportadas: `BASE_URL`, `KEYCLOAK_URL`, `REALM`, `CLIENT_ID`,
`KC_USERNAME`, `KC_PASSWORD`.

## 6. Perfiles de prueba

### 6.1 Smoke (`k6/smoke/smoke.js`)

- **Escenario:** 1 usuario virtual durante 15 s (1 VU).
- **Objetivo:** validar que el API responde sin errores básicos tras un despliegue.
- **Umbrales:**
  - `http_req_failed` rate < 0.01 (< 1% errores).
  - `http_req_duration` p95 < 800 ms.
  - `checks` rate > 0.95 (> 95% checks exitosos).

### 6.2 Load (`k6/load/load.js`)

- **Escenario:** ramp-up gradual a 5 VUs (2 min), sostén 3 min, ramp-down (2 min).
- **Objetivo:** comportamiento bajo carga sostenida sobre `GET /api/reservas`.
- **Umbrales:**
  - `http_req_failed` rate < 0.05 (< 5% errores).
  - `http_req_duration` p95 < 2000 ms.
  - `checks` rate > 0.95.

### 6.3 Stress (`k6/stress/stress.js`)

- **Escenario:** ramp-up progresivo 10 VUs (2 min) → 30 VUs (2 min) → 50 VUs (2 min) → ramp-down (2 min).
- **Objetivo:** buscar el punto de quiebre bajo tensión.
- **Umbrales:**
  - `http_req_failed` rate < 0.10 (< 10% errores).
  - `http_req_duration` p95 < 5000 ms.

## 7. Procedimiento de ejecución en entorno local

### 7.1 Requisitos

- Docker Compose (stack arriba levantado y `healthy`).
- K6 CLI instalado:
  - **Windows:** `choco install k6 -y` (requiere admin) o descarga manual desde
    <https://github.com/grafana/k6/releases>.
  - **Linux/macOS:** `sudo apt-get install k6` / `brew install k6`.
  - **Docker:** `docker run -i grafana/k6 run -` con script montado.

### 7.2 Ejecución

```bash
# 1) Smoke
k6 run k6/smoke/smoke.js

# 2) Load
k6 run k6/load/load.js

# 3) Stress
k6 run k6/stress/stress.js
```

### 7.3 Ejecución con entorno personalizado

```bash
BASE_URL=http://localhost:8080 \
KEYCLOAK_URL=http://localhost:8081 \
k6 run k6/smoke/smoke.js
```

### 7.4 Exportar resultados a JSON (para reporte)

```bash
k6 run k6/load/load.js --out json=/tmp/k6-load-report.json
```

El reporte por consola se genera automáticamente al final de cada ejecución; con
`--out json` se exporta el detalle crudo para análisis e historización.

## 8. Métricas reportadas por K6 y criterios

| Métrica | Descripción | Umbral por defecto |
|---|---|---|
| `http_req_duration` | Latencia de la petición HTTP | p95 < 800 ms (smoke) / 2 s (load) / 5 s (stress) |
| `http_req_failed` | Porcentaje de peticiones fallidas | < 1% (smoke) / < 5% (load) / < 10% (stress) |
| `checks` | Tasa de checks superados | > 0.95 (smoke/load) / > 0.90 (stress) |
| `iterations` | Iteraciones completadas | — |
| `rps` / `vus` | Throughput y usuarios virtuales activos | — |

## 9. Criterios de salida

- **Smoke:** 0 errores, p95 < 800 ms → el backend responde correctamente.
- **Load:** < 5% errores y p95 < 2 s con 5 VUs sostenidos → comportamiento aceptable.
- **Stress:** tolerancia a tensión sin agotamiento severo (< 10% errores) hasta 50 VUs.

## 10. Cómo se documenta el reporte

1. Ejecutar el perfil correspondiente.
2. Copiar el resumen de consola de K6 (métricas, p95, errores, VUs).
3. Guardar/exportar a JSON si se requiere análisis histórico.
4. Registrar en este reporte los resultados obtenidos en el entorno local.

## 11. Resultados obtenidos (entorno local, ejecución real)

Ejecutado en este entorno con **K6 v0.54.0** (`k6.exe` descargado de GitHub releases;
`choco` no está disponible) contra el stack levantado con `docker compose up -d
mariadb keycloak backend`, usuario `admin` / `Admin123*`:

| Perfil | Escenario | VUs | Iteraciones | `checks` | `http_req_failed` | `http_req_duration` p95 | Resultado |
|---|---|---|---|---|---|---|---|
| **Smoke** | `GET /api/habitaciones` | 1 (15 s) | 14 | **100 %** (14/14) | **0 %** (0/28) | **47.68 ms** (< 800 ms) | ✅ PASS |
| **Load** | `GET /api/reservas?estado=CONFIRMADA&desde&hasta` | 5 (7 m) | 765 | **100 %** (765/765) | **0 %** (0/1530) | **42.73 ms** (< 2 s) | ✅ PASS |
| **Stress** | `GET /api/habitaciones/disponibles?fechaInicio&fechaFin` | 50 (8 m) | 9138 | **100 %** (9138/9138) | **0 %** (0/18276) | **399.62 ms** (< 5 s) | ✅ PASS |

Detalle:

- **Smoke:** `GET /api/habitaciones responde 200` ✓; `http_req_duration` avg 38.92 ms, max 378.82 ms; `http_reqs` 28.
- **Load:** `GET /api/reservas responde 200` ✓; `http_req_duration` avg 22.38 ms, med 28.01 ms, max 244.06 ms; `http_reqs` 1530 (~3.6 req/s); `vus_max` 5.
- **Stress:** `GET /api/habitaciones/disponibles responde 200` ✓; `http_req_duration` avg 89.05 ms, med 21.17 ms, max 829.14 ms; `http_reqs` 18276 (~38 req/s); `vus_max` 50.

### 11.1 Comando exacto utilizado (Windows)

```powershell
# $k6 = ruta al k6.exe instalado (p.ej. tras descargar K6 desde GitHub releases)
& $k6 run k6/smoke/smoke.js
& $k6 run k6/load/load.js
& $k6 run k6/stress/stress.js
```

### 11.2 Notas de implementación (verificado)

- **Autenticación K6:** se usa `grant_type=password` (K6) con `client_id=choquequirao-frontend`.
  Variables de entorno `KC_USERNAME`/`KC_PASSWORD`. **No** usar `USERNAME`/`PASSWORD`:
  en Windows `USERNAME` colisiona con `%USERNAME%` del sistema (`invalid_grant`).
- **Query params:** K6 v0.54.0 no anexa `params.qs` en estos `http.get`; se construye la
  query string manualmente en la URL.
- **Instalación K6 local:** `choco install k6 -y` (no disponible aquí) → descargar
  `k6-vX.Y.Z-windows-amd64.zip` desde GitHub releases, extraer y usar `k6.exe`.
- **Aviso de CLI en Windows/PowerShell:** `k6.exe` escribe en `stderr`, que PowerShell
  5.1 puede envolver como `NativeCommandError`; **no basta el exit code** para juzgar el
  resultado: se debe verificar el resumen de umbrales (ausencia de `thresholds on
  metrics ... have been crossed`) y las métricas (`http_req_failed`, `checks`, p95).

## 12. Pendientes

- Integrar ejecución K6 en CI (workflow `frontend-ci.yml` / `backend-ci.yml`).
- Reporte visual/HTML local (p.ej., `k6-to-html` o export a K6 Cloud/Grafana).
- Pruebas de estrés sobre endpoints de escritura (reservas) con datos controlados.

---

**Conclusión:** la batería K6 local está implementada (`k6/smoke`, `k6/load`, `k6/stress`)
con umbrales definidos, procedimiento de ejecución documentado y **ejecución real
verificada** (sección 11): los tres perfiles **PASAN** con 0 % de errores, checks al
100 % y latencias dentro de umbral en el entorno local.

---

## 13. Ejecución 2026-12-15 — concurrencia soportada con respuesta ≤ 3 s

Re-ejecución completa con **K6 v2.4.0** (`k6.exe` oficial de GitHub releases, Windows
amd64) contra el stack Docker local (`mariadb` + `keycloak` + `backend`), exportando
JSON crudo (`--out json=k6/results/*-20261215.json`) para análisis por etapa.
Cada iteración VU ejecuta `POST /token` (Keycloak) + 1 GET a la API + `sleep(1)`
(el escenario más exigente: la SPA real reutiliza el token ~5 min, no lo pide por
petición).

| Perfil | VUs | Iteraciones | `checks` | `http_req_failed` | p95 global | p95 solo API | Máx. global | Resultado |
|---|---|---|---|---|---|---|---|---|
| **Smoke** | 1 (15 s) | 13 | 100 % | 0 % (0/26) | 163 ms | — | 612 ms | ✅ PASS |
| **Load** | 5 (7 min) | 746 | 100 % | 0 % (0/1492) | 102 ms | 21 ms | 363 ms | ✅ PASS |
| **Stress** | 10→30→50 (8 min) | 8104 | 100 % | 0 % (0/16208) | 799 ms | 7 ms | 1368 ms | ✅ PASS |

### 13.1 Stress por etapa (ventanas estables, del JSON crudo)

| Ventana | VU | API: p95 | API: máx. | Con token: p95 | Con token: máx. | > 3 s |
|---|---|---|---|---|---|---|
| 60–120 s | ≈10 | 9 ms | 21 ms | 103 ms | 286 ms | 0 |
| 180–240 s | ≈30 | 6 ms | 136 ms | 529 ms | 814 ms | 0 |
| 300–360 s | ≈50 | 6 ms | 19 ms | 960 ms | 1368 ms | 0 |

### 13.2 Conclusión de concurrencia

- **El sistema soporta al menos 50 usuarios concurrentes con tiempos de respuesta
  ≤ 3 segundos**: a 50 VU ninguna de las 16 208 peticiones superó los 3 s
  (máximo global 1368 ms) y la tasa de fallos fue 0 %.
- La **API de negocio** no es el cuello de botella: `GET /habitaciones/disponibles`
  responde en p95 de **5–7 ms** incluso a 50 VU (avg 4–5 ms).
- El mayor consumo de latencia está en la **emisión del token en Keycloak**
  (p95 ≈960 ms a 50 VU emitiendo un token por iteración), aun así dentro del
  presupuesto de 3 s. En uso real este costo se amortiza reutilizando el JWT.
- No se alcanzó punto de quiebre dentro del perfil probado (10→30→50 VU);
  extender la rampa sería el siguiente paso si se requiere una cota mayor.
