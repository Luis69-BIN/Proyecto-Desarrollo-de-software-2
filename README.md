# Reservas Choquequirao — v2.0

Sistema web de reservas para un hostal en Abancay. Monorepo con backend Spring
Boot, frontend Angular, Keycloak como proveedor de identidad y **MariaDB 11**,
todo orquestado con Docker Compose.

> **Estado del refactor:** Fase 1 (monorepo e infraestructura) completada.
> Fases 2, 3 y 4 completadas y verificadas el 2026-12-01.
>
> - **Fase 2:** backend Spring Boot en 5 capas (`controller`, `dto`,
>   `mapper`, `service`, `repository`, `specification`) con Criteria API y 127
>   tests (JaCoCo > 80 %).
> - **Fase 3:** frontend Angular en 4 capas con cliente OpenAPI generado,
>   facades con signals y vistas de presentación; 187 tests (lcov > 80 %).
> - **Fase 4:** SonarQube analizado con 0 issues abiertos y coberturas
>   superiores al 80 %.
>
> El mapa de migración está en [`docs/ESTRUCTURA.md`](docs/ESTRUCTURA.md).

---

## 1. Alcance funcional

| Módulo | Requisito | Roles |
|---|---|---|
| Habitaciones | CRUD, tipo, precio/noche, estado operativo (RF02) | ADMIN (escritura) / RECEPCIONISTA (lectura y estado) |
| Huéspedes | CRUD con DNI único (RF03) | ADMIN / RECEPCIONISTA |
| Calendario y reservas | Grilla habitación × día, creación/edición, anti-solapamiento (RF04, RN01) | ADMIN / RECEPCIONISTA |
| Check-in / Check-out | Cambio de estados y habitación (RF05, RN02) | ADMIN / RECEPCIONISTA |
| Reportes PDF | Ocupación e ingresos por rango de fechas (RF06) | solo ADMIN |

**Fuera de alcance:** pasarela de pagos en línea e integraciones con
Booking/Airbnb.

---

## 2. Stack y versiones fijadas

| Capa | Tecnología | Versión |
|---|---|---|
| Backend | Java + Spring Boot (Web MVC, Data JPA, Security OAuth2 Resource Server, Validation, Actuator) | Java 21 · Boot **3.5.16** |
| PDF | OpenPDF (`org.openpdf`) | **3.0.7** |
| OpenAPI | springdoc-openapi | **2.8.17** |
| Base de datos | MariaDB | **11.8** |
| Identidad | Keycloak (realm `choquequirao`) | **26.8.2** |
| Frontend | Angular standalone + TypeScript | **22.3.0** |
| Auth SPA | keycloak-angular / keycloak-js | 22.x / 26.x |
| Servidor web SPA | Nginx | 1.29-alpine |
| Calidad | SonarQube (perfil `qa`) + PostgreSQL 17 | `lts-community` |
| Orquestación | Docker Compose | v2 |

> Spring Boot se mantiene en la línea **3.x** por requisito explícito.

---

## 3. Arquitectura

```mermaid
flowchart LR
    U[Usuario<br/>navegador] -->|HTTP :4200| N[Nginx<br/>Angular 22 SPA]
    N -->|OIDC Authorization Code + PKCE| K[Keycloak 26.8.2<br/>:8081]
    N -->|REST + Bearer JWT| B[Spring Boot 3.5<br/>:8080 /api]
    B -->|JDBC| M[(MariaDB 11.8<br/>schema choquequirao)]
    K -->|JDBC| M2[(MariaDB 11.8<br/>schema keycloak)]
    B -.->|JWKS interno<br/>http://keycloak:8080| K
```

Decisiones clave:

- **Una sola MariaDB, dos esquemas:** `choquequirao` (negocio) y `keycloak`
  (identidad). El esquema de Keycloak se crea en `mariadb/init.sql`.
- **Issuer público vs. JWKS interno:** el navegador obtiene tokens con
  `iss = http://localhost:8081/realms/choquequirao`, mientras el backend, dentro
  de la red Docker, descarga las claves desde
  `http://keycloak:8080/.../certs`. El backend configura un `JwtDecoder` con
  `NimbusJwtDecoder.withJwkSetUri(...)` y valida el issuer explícitamente.
- **Audiencia:** el cliente SPA añade `aud = choquequirao-backend` mediante un
  *audience mapper*. El backend valida firma, issuer y audiencia.
- **Autorización por roles de realm:** `ADMIN` o `RECEPCIONISTA`; Spring
  Security los expone como `ROLE_ADMIN` / `ROLE_RECEPCIONISTA`.

### Arquitectura objetivo por capas

Backend (5 capas): `controller` → `dto`/`mapper` → `service` → `repository` →
`specification` (JPA Criteria API).

Frontend (4 capas): `core/api-generated` → `core/interceptors` →
`core/facades` (Angular Signals) → `features`/`layout` (solo presentación).

El detalle y el mapeo desde v1.0 están en
[`docs/ESTRUCTURA.md`](docs/ESTRUCTURA.md).

---

## 4. Estructura del repositorio

```text
Proyecto del curso/
├── backend/                    # Spring Boot 3.x (Java 21)
│   ├── src/
│   ├── Dockerfile
│   └── pom.xml
├── frontend/                   # Angular 22 standalone
│   ├── src/app/
│   ├── nginx/default.conf      # SPA fallback + proxy /api + healthcheck
│   ├── Dockerfile
│   └── package.json
├── keycloak/
│   └── realm-export.json       # realm, roles, clientes y usuarios de prueba
├── mariadb/
│   └── init.sql                # crea el schema `keycloak` y grants
├── k6/                         # Fase 4: smoke, load, stress y reportes
├── .github/workflows/          # Fase 4: backend-ci.yml, frontend-ci.yml
├── .teamcity/
│   └── settings.kts            # Pipeline CI/CD en Kotlin DSL (backend + frontend)
├── teamcity/                   # Servidor + agente de TeamCity (Docker)
│   ├── docker-compose.yml
│   └── agent/Dockerfile
├── deploy/
│   └── azure/cloud-init.yaml    # Docker/Git listos al crear la VM
├── docs/
│   ├── ESTRUCTURA.md           # estructura objetivo y mapa de migración
│   ├── TEAMCITY.md             # guía de la implementación CI/CD
│   └── DESPLIEGUE_AZURE.md      # despliegue en la nube (Azure for Students)
├── docker-compose.yml          # local + perfil `qa` (SonarQube)
├── docker-compose.prod.yml     # despliegue en VM (Azure for Students)
├── .env.example
├── .env.prod.example
└── README.md
```

---

## 5. Puesta en marcha

### 5.1 Requisitos

- Docker Desktop con Docker Compose v2.
- (Desarrollo local, opcional) JDK 21, Maven 3.9+, Node 24+.

### 5.2 Variables de entorno

```bash
cp .env.example .env
```

Valores por defecto en desarrollo:

| Variable | Valor |
|---|---|
| `MARIADB_DATABASE` | `choquequirao` |
| `MARIADB_USER` | `choquequirao` |
| `MARIADB_PASSWORD` | `choquequirao_2026` |
| `MARIADB_ROOT_PASSWORD` | `choquequirao_root_2026` |
| `MARIADB_PORT` | `3307` |
| `KEYCLOAK_PUBLIC_URL` | `http://localhost:8081` |

### 5.3 Solo infraestructura (MariaDB + Keycloak)

```bash
docker compose up -d mariadb keycloak
docker compose ps
docker compose logs -f keycloak      # esperar "Realm 'choquequirao' imported"
```

### 5.4 Stack completo

```bash
docker compose up -d --build
```

### 5.5 Perfil de calidad (SonarQube)

```bash
docker compose --profile qa up -d sonarqube
```

- SonarQube: `http://localhost:9000` (primer login `admin` / `admin`).
- Levanta además un PostgreSQL dedicado (`sonar-db`) y no afecta al stack de la
  aplicación.
- Este perfil es opcional; los pipelines de la Fase 4 lo usarán en CI.

### 5.6 Frontend en modo desarrollo

Con el backend publicado en `localhost:8080` y proxy `/api`:

```bash
cd frontend
npm install
npm start        # http://localhost:4200
```

### 5.7 Reset total

```bash
docker compose down -v
docker compose up -d --build
```

> `down -v` elimina los volúmenes de MariaDB y de SonarQube. El realm solo se
> importa cuando la base `keycloak` está vacía; por eso un cambio en
> `realm-export.json` requiere `down -v` (o editar el realm en la consola).
>
> El volumen antiguo de MySQL 8.4 (`choquequirao-mysql-data`) ya no se usa. Si
> no necesitas sus datos, puedes borrarlo con
> `docker volume rm choquequirao-mysql-data`.

---

## 6. Servicios, URLs y credenciales

| Servicio | URL | Credenciales |
|---|---|---|
| Frontend | http://localhost:4200 | login vía Keycloak |
| Backend API | http://localhost:8080/api | Bearer JWT |
| Swagger UI | http://localhost:8080/swagger-ui.html | — |
| OpenAPI JSON | http://localhost:8080/v3/api-docs | — |
| Keycloak | http://localhost:8081 | `admin` / `admin` (consola) |
| MariaDB | `localhost:3307` | `choquequirao` / `choquequirao_2026` |
| SonarQube (perfil `qa`) | http://localhost:9000 | `admin` / `admin` (primer arranque) |

Usuarios de aplicación:

| Usuario | Password | Rol |
|---|---|---|
| `admin` | `Admin123*` | `ADMIN` |
| `recepcionista` | `Recepcion123*` | `RECEPCIONISTA` |

Los usuarios son **de prueba/local**. Cámbialos antes de cualquier despliegue
real.

---

## 7. Keycloak: realm, clientes y usuarios

| Elemento | Valor |
|---|---|
| Realm | `choquequirao` |
| Roles de realm | `ADMIN`, `RECEPCIONISTA` |
| Cliente SPA | `choquequirao-frontend` (público, PKCE S256) |
| Cliente API | `choquequirao-backend` (bearer-only, solo audiencia) |

### Verificación rápida del token (desarrollo)

`directAccessGrantsEnabled` está habilitado solo para pruebas y para K6; la SPA
usa Authorization Code + PKCE.

```powershell
$body = @{
  grant_type = 'password'
  client_id  = 'choquequirao-frontend'
  username   = 'admin'
  password   = 'Admin123*'
  scope      = 'openid'
}
$token = (Invoke-RestMethod -Method Post `
  -Uri 'http://localhost:8081/realms/choquequirao/protocol/openid-connect/token' `
  -Body $body).access_token

$p = $token.Split('.')[1].Replace('-','+').Replace('_','/')
while ($p.Length % 4) { $p += '=' }
[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($p)) | ConvertFrom-Json |
  Select-Object iss, preferred_username, aud, @{n='roles';e={$_.realm_access.roles}}
```

Resultado esperado:

```text
iss   : http://localhost:8081/realms/choquequirao
user  : admin
aud   : choquequirao-backend
roles : ADMIN
```

---

## 8. API REST

Base: `http://localhost:8080/api` (requiere `Authorization: Bearer <JWT>`).
Documentación interactiva: `http://localhost:8080/swagger-ui.html`.

| Método | Ruta | Rol | Descripción |
|---|---|---|---|
| GET | `/habitaciones` | ambos | Lista habitaciones (filtro `estado`) |
| GET | `/habitaciones/disponibles?fechaInicio&fechaFin` | ambos | Habitaciones libres en el rango |
| GET | `/habitaciones/{id}` | ambos | Detalle |
| POST | `/habitaciones` | ADMIN | Crear habitación y tarifa |
| PUT | `/habitaciones/{id}` | ADMIN | Editar habitación y tarifa |
| PATCH | `/habitaciones/{id}/estado` | ambos | Estado operativo (`DISPONIBLE`, `LIMPIEZA`, …) |
| DELETE | `/habitaciones/{id}` | ADMIN | Eliminar (bloqueado si tiene reservas) |
| GET/POST/PUT/DELETE | `/huespedes` | ambos | CRUD de huéspedes (DNI único) |
| GET | `/reservas?estado&habitacionId&desde&hasta` | ambos | Listado filtrado |
| GET | `/reservas/{id}` | ambos | Detalle |
| POST | `/reservas` | ambos | Crear reserva (RN01) |
| PUT | `/reservas/{id}` | ambos | Editar reserva (RN01) |
| PATCH | `/reservas/{id}/confirmar` | ambos | `PENDIENTE_PAGO → CONFIRMADA` |
| PATCH | `/reservas/{id}/check-in` | ambos | `CONFIRMADA → CHECK_IN` (habitación `OCUPADA`) |
| PATCH | `/reservas/{id}/check-out` | ambos | `CHECK_IN → CHECK_OUT` (habitación `LIMPIEZA`, RN02) |
| PATCH | `/reservas/{id}/cancelar` | ambos | Cancela reservas vivas |
| GET | `/calendario?desde&hasta` | ambos | Grilla habitación × día |
| GET | `/reportes/ocupacion?fechaInicio&fechaFin` | ADMIN | Reporte JSON (ocupación e ingresos) |
| GET | `/reportes/ocupacion/pdf?fechaInicio&fechaFin` | ADMIN | Reporte PDF descargable |
| GET | `/perfil` | ambos | Usuario y roles del token |

Los errores usan **RFC 7807 (`ProblemDetail`)**. Un cruce de fechas responde
`409` con la lista `habitacionesLibres` del rango solicitado.

### RN01 — Cero cruces de reservas

El backend impide el solapamiento para una misma habitación dentro de una
transacción, con bloqueo pesimista de la habitación:

```text
fechaInicio < :nuevaFechaFin
AND fechaFin > :nuevaFechaInicio
AND estado IN (CONFIRMADA, PENDIENTE_PAGO, CHECK_IN)
```

En la Fase 2 esta consulta se implementa con **JPA Criteria API**
(`Specification<Reserva>`). Ante un cruce: **HTTP 409 Conflict** con las
habitaciones libres para el rango. `CHECK_OUT` y `CANCELADA` no bloquean nuevas
reservas.

### RN02 — Check-out

`CHECK_OUT` cambia la reserva a `CHECK_OUT` y la habitación pasa
automáticamente a `LIMPIEZA`. El paso `LIMPIEZA → DISPONIBLE` queda como acción
operativa del personal.

### RF06 — Reportes

`GET /api/reportes/ocupacion/pdf?fechaInicio=...&fechaFin=...` devuelve
`application/pdf` (OpenPDF) con porcentaje de ocupación e ingresos del periodo.
Protegido con `hasRole('ADMIN')`. La variante sin `/pdf` devuelve los mismos
datos en JSON.

- Ocupación: reservas `CONFIRMADA`, `PENDIENTE_PAGO`, `CHECK_IN` y `CHECK_OUT`.
- Ingresos: excluyen `PENDIENTE_PAGO`; las noches se prorratean al rango.

---

## 9. Estado del plan de refactorización

- [x] **Fase 0 — v1.0 funcional**
  - Infraestructura, backend con RN01/RN02/RN03, frontend Angular con Keycloak.
  - 28 pruebas de backend y 6 de frontend aprobadas; flujo completo verificado.

- [x] **Fase 1 — Reestructuración del monorepo e infraestructura**
  - Monorepo definitivo: `backend/`, `frontend/`, `keycloak/`, `mariadb/`,
    `k6/`, `.github/workflows/`, `docs/`.
  - Migración de MySQL 8.4 a **MariaDB 11.8** (driver JDBC, variables de
    entorno, healthcheck y volumen).
  - `mariadb/init.sql` crea el esquema `keycloak` y otorga permisos.
  - Keycloak 26.8.2 sobre MariaDB (`KC_DB=mariadb`).
  - `docker-compose.yml` con perfil `qa` para SonarQube + PostgreSQL.
  - Mapa de migración y arquitectura objetivo en `docs/ESTRUCTURA.md`.
  - **Verificado el 2026-12-01:** los 4 servicios principales están `healthy`;
    MariaDB `11.8.10` contiene los esquemas `choquequirao` y `keycloak`;
    Keycloak 26.8.2 importó el realm sobre MariaDB; el backend usa el driver
    MariaDB; los 28 tests siguen pasando; smoke test de API correcto (reserva,
    `409` con habitaciones libres, check-in/check-out y PDF `%PDF-2.0`);
    SonarQube responde `UP` en `http://localhost:9000`. Los datos de prueba se
    eliminaron al finalizar.

- [x] **Fase 2 — Backend en 5 capas + Criteria API + tests > 80 %**
  - `controller`, `dto`, `mapper`, `service`, `repository`, `specification`.
  - JUnit 5 + Mockito + JaCoCo; seguridad, RN01, RN02 y PDF.
  - Verificado el 2026-12-01: 127 tests aprobados (`BUILD SUCCESS`), cobertura
    de líneas **92.4 %** (> 80 %) y **0 issues** abiertos en SonarQube.

- [x] **Fase 3 — Frontend en 4 capas + OpenAPI + tests > 80 %**
  - Cliente generado, interceptores, facades con signals y vistas limpias.
  - Cobertura `lcov.info`.
  - Verificado el 2026-12-01: 187 tests aprobados en 33 archivos, cobertura de
    líneas **93.66 %**, branches **91.69 %**, funciones **95.98 %**; build OK.

- [ ] **Fase 4 — SonarQube, K6, CI/CD y despliegue cloud + No-IP**
  - `sonar-project.properties`, scripts K6 y reportes local/producción.
  - Scripts K6 de smoke/load/stress y **reporte detallado**: `k6/` y
    `docs/REPORTE_K6.md` ✅.
  - `backend-ci.yml` / `frontend-ci.yml` con Quality Gate.
  - Pipeline de TeamCity (`BackendCI`, `FrontendCI`, `CICompleto`) con guía
    [`docs/TEAMCITY.md`](docs/TEAMCITY.md) ✅.
  - `docker-compose.prod.yml` y guía de despliegue en Azure for Students
    ([`docs/DESPLIEGUE_AZURE.md`](docs/DESPLIEGUE_AZURE.md)) ✅.

  > **Fase 4 (avanzada el 2026-12-01):** escaneos `sonar-scanner` (backend y
  > frontend) con **EXECUTION SUCCESS**, **0 issues abiertos**, Quality Gates **OK**;
  > coberturas reportadas (**backend 92.4 %**, **frontend 93.2 %**). Batería de
  > rendimiento/estrés con **K6** implementada y reportada en
  > `docs/REPORTE_K6.md` (entorno local).

---

## 10. Comandos útiles

```bash
docker compose ps
docker compose logs -f mariadb
docker compose logs -f keycloak
docker compose logs -f backend
docker compose exec mariadb mariadb -uchoquequirao -pchoquequirao_2026 -e "SHOW DATABASES;"
docker compose exec keycloak /opt/keycloak/bin/kc.sh show-config
docker compose --profile qa ps
```

Backend local:

```bash
cd backend
./mvnw clean test
./mvnw spring-boot:run
```

Frontend local:

```bash
cd frontend
npm install
npm start
npm run build
```

Pruebas de rendimiento y estrés (K6):

```bash
# Levantar el entorno (MariaDB + Keycloak + Backend)
docker compose up -d mariadb keycloak backend

# Instalar K6 (Windows: choco install k6 -y | Linux/macOS: apt-get install k6 | brew install k6)
# Ejecutar perfiles
k6 run k6/smoke/smoke.js      # sanoamiento
k6 run k6/load/load.js        # carga sostenida (5 VUs)
k6 run k6/stress/stress.js    # estrés (10 -> 30 -> 50 VUs)

# Reporte detallado: docs/REPORTE_K6.md
```

---

## 11. CI/CD con TeamCity

La pipeline está versionada como código en [`.teamcity/settings.kts`](.teamcity/settings.kts):

| Build configuration | Qué hace |
|---|---|
| `BackendCI` | `mvn -B clean verify` (127 tests, JaCoCo) + artefactos (Surefire, cobertura, JAR) |
| `FrontendCI` | `npm ci` + tests con cobertura `lcov` + `ng build` + artefactos (`coverage`, `dist`) |
| `CICompleto` | Build compuesta con dependencias snapshot a backend y frontend |

Arranque local del servidor y del agente (Docker):

```bash
cd teamcity
docker compose up -d --build     # http://localhost:8111
```

La guía completa (instalación, conexión del repositorio, Versioned Settings,
autorización del agente, guion de sustentación y preguntas frecuentes) está en
[`docs/TEAMCITY.md`](docs/TEAMCITY.md).

### Despliegue en la nube (Azure for Students)

Guía paso a paso: [`docs/DESPLIEGUE_AZURE.md`](docs/DESPLIEGUE_AZURE.md).
Resumen en la VM:

```bash
cp .env.prod.example .env.prod   # editar PUBLIC_HOST y contraseñas
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```
