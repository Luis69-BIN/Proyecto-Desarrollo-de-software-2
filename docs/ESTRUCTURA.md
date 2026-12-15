# Estructura definitiva y mapa de migración

Este documento fija la estructura objetivo del repositorio y cómo se migra el
código de la versión 1.0 (arquitectura por capas "de facto") a la arquitectura
estricta exigida en la versión 2.0.

> Estado: **Fase 1 completada**. Las fases 2, 3 y 4 se ejecutan en ese orden y
> cada una requiere confirmación antes de continuar.

---

## 1. Árbol objetivo del monorepo

```text
Proyecto del curso/
├── backend/                          # Spring Boot 3.5 · Java 21 · Maven
│   ├── src/main/java/com/choquequirao/reservas/
│   │   ├── controller/               # (Fase 2) @RestController + OpenAPI
│   │   ├── dto/                      # (Fase 2) records de entrada/salida
│   │   ├── mapper/                   # (Fase 2) entidad <-> DTO
│   │   ├── service/                  # negocio + @Transactional + PDF
│   │   ├── repository/               # JpaRepository + JpaSpecificationExecutor
│   │   ├── specification/            # (Fase 2) Criteria API
│   │   ├── domain/                   # entidades y enums JPA
│   │   ├── config/                   # seguridad, OpenAPI, properties
│   │   └── exception/                # excepciones de negocio
│   ├── src/test/java/...             # JUnit 5 + Mockito + JaCoCo (Fase 2)
│   ├── Dockerfile
│   ├── pom.xml
│   └── sonar-project.properties      # (Fase 4)
├── frontend/                         # Angular 22 standalone + signals
│   ├── src/app/
│   │   ├── core/
│   │   │   ├── api-generated/        # (Fase 3) cliente OpenAPI
│   │   │   ├── interceptors/         # (Fase 3) Bearer, loading, errores
│   │   │   ├── facades/              # (Fase 3) estado con signals
│   │   │   ├── auth/                 # guards y servicio Keycloak
│   │   │   └── ...
│   │   ├── features/                 # vistas standalone (solo presentación)
│   │   ├── layout/                   # shell y navegación
│   │   └── shared/                   # UI reutilizable
│   ├── nginx/default.conf
│   ├── Dockerfile
│   ├── package.json
│   └── sonar-project.properties      # (Fase 4)
├── keycloak/
│   └── realm-export.json             # Keycloak 26.8.2 (realm choquequirao)
├── mariadb/
│   └── init.sql                      # crea schema keycloak + grants
├── k6/                               # smoke, load, stress (K6) + docs/REPORTE_K6.md
├── .github/workflows/                # (Fase 4) backend-ci.yml, frontend-ci.yml
├── docs/
│   └── ESTRUCTURA.md                 # este documento
├── docker-compose.yml                # local + perfil qa (SonarQube)
├── docker-compose.prod.yml           # (Fase 4)
├── .env.example
└── README.md
```

---

## 2. Mapa de migración — infraestructura

| v1.0 | v2.0 | Fase | Acción |
|---|---|---|---|
| `Backend/` | `backend/` | 1 | Renombrado (case-sensitive en Linux/CI) |
| `infra/mysql/init/01-keycloak-db.sh` | `mariadb/init.sql` | 1 | Script SQL idempotente; crea schema `keycloak` y grants |
| `mysql:8.4` | `mariadb:11.8` | 1 | Cambio de motor y de variables `MYSQL_*` → `MARIADB_*` |
| `mysql_data` | `mariadb_data` | 1 | Volumen nuevo (MariaDB no reutiliza el datadir de MySQL 8.4) |
| `mysql` (servicio) | `mariadb` (servicio) | 1 | Healthcheck `healthcheck.sh`; host JDBC `mariadb` |
| `jdbc:mysql://…` / MySQL Connector/J | `jdbc:mariadb://…` / MariaDB Connector/J | 1 | `pom.xml` + `application.yml` |
| Keycloak `KC_DB=mysql` | Keycloak `KC_DB=mariadb` | 1 | Misma instancia, schema `keycloak` |
| — | perfil `qa` (SonarQube + PostgreSQL) | 1 | `docker compose --profile qa up -d sonarqube` |
| — | `k6/`, `.github/workflows/` | 1 | Carpetas creadas; contenido en Fase 4 |

---

## 3. Mapa de migración — backend (5 capas)

| v1.0 | v2.0 | Fase | Detalle |
|---|---|---|---|
| `web/HabitacionController`, `web/HuespedController`, `web/ReservaController`, `web/CalendarioController`, `web/ReporteController`, `web/PerfilController` | `controller/` | 2 | Sin lógica de negocio; solo validación de entrada y llamada al servicio; anotaciones OpenAPI |
| `web/GlobalExceptionHandler` | `controller/` (handler) o `exception/` | 2 | Mantener `ProblemDetail` RFC 7807 |
| `web/dto/**` | `dto/**` | 2 | Records de request/response; nunca entidades JPA |
| — | `mapper/**` | 2 | Mappers dedicados entidad ↔ DTO |
| `service/*` | `service/*` | 2 | `@Transactional`, RN01/RN02/RN03, PDF con OpenPDF |
| `service/reporte/*` | `service/reporte/*` | 2 | Datos del reporte y composición del PDF |
| `repository/*` | `repository/*` | 2 | Añadir `JpaSpecificationExecutor` |
| `repository/spec/ReservaSpecifications` | `specification/` | 2 | Criteria API: solapamientos, disponibilidad, métricas |
| `domain/**`, `exception/**`, `config/**` | igual | 2 | Reubicación mínima y limpieza |
| consultas derivadas / `@Query` de solapamiento | `specification/ReservaSpecification` | 2 | `fechaInicio < :nuevaFechaFin AND fechaFin > :nuevaFechaInicio` sobre estados activos |
| consultas de reportes | `specification/ReporteSpecification` | 2 | Métricas por rango con Criteria API |

Reglas que no cambian:

- RN01: cero cruces; bloqueo pesimista de la habitación dentro de `@Transactional`.
- RN01 en conflicto: HTTP `409` con `habitacionesLibres`.
- RN02: check-out → reserva `CHECK_OUT` y habitación `LIMPIEZA`.
- RN03 / RF01: `ADMIN` todo; `RECEPCIONISTA` sin tarifas ni reportes.
- Snapshot de tarifa (`precioPorNoche`, `total`) en la reserva.
- Reportes: ocupación incluye `CONFIRMADA`, `PENDIENTE_PAGO`, `CHECK_IN`,
  `CHECK_OUT`; ingresos excluyen `PENDIENTE_PAGO`; noches prorrateadas al rango.

---

## 4. Mapa de migración — frontend (4 capas)

| v1.0 | v2.0 | Fase | Detalle |
|---|---|---|---|
| `core/services/habitacion.service.ts` | `core/api-generated/` | 3 | Reemplazado por cliente OpenAPI |
| `core/services/huesped.service.ts` | `core/api-generated/` | 3 | Ídem |
| `core/services/reserva.service.ts` | `core/api-generated/` | 3 | Ídem |
| `core/services/reporte.service.ts` | `core/api-generated/` | 3 | Ídem (blob PDF) |
| `core/services/perfil.service.ts` | `core/api-generated/` | 3 | Ídem |
| `core/services/toast.service.ts` | `core/facades/` o `shared/` | 3 | Estado global de notificaciones |
| `core/models.ts` | `core/api-generated/model/` | 3 | Modelos generados desde OpenAPI |
| lógica de `features/calendario/calendario.ts` | `core/facades/calendario.facade.ts` | 3 | Grilla Gantt, segmentos, fechas, selección |
| lógica de `features/reservas/*.ts` | `core/facades/reservas.facade.ts` | 3 | Estado, validaciones, manejo de 409 |
| lógica de `features/habitaciones/*.ts` | `core/facades/habitaciones.facade.ts` | 3 | Estado y permisos de UI |
| lógica de `features/huespedes/*.ts` | `core/facades/huespedes.facade.ts` | 3 | Estado y validaciones |
| lógica de `features/reportes/*.ts` | `core/facades/reportes.facade.ts` | 3 | KPIs y descarga de PDF |
| `app.config.ts` (interceptor Bearer) | `core/interceptors/` | 3 | Bearer, loading global, 401/403/409 |
| `core/date.util.ts`, `core/error.util.ts` | `core/facades/` / `core/utils/` | 3 | Utilidades puras y testeables |
| `features/**`, `layout/**` | `features/**`, `layout/**` | 3 | Solo presentación; consumen facades, sin HTTP |

Reglas que no cambian:

- Guards de autenticación y de rol (`ADMIN` para reportes y escritura de tarifas).
- Keycloak `login-required` + PKCE S256.
- Colores por estado de reserva en el Gantt.
- Sugerencias de habitaciones libres al recibir 409.
- Descarga de PDF solo para `ADMIN`.

---

## 5. Puertos y URLs locales

| Servicio | URL / puerto | Credenciales |
|---|---|---|
| Frontend | http://localhost:4200 | login vía Keycloak |
| Backend API | http://localhost:8080/api | Bearer JWT |
| Swagger UI | http://localhost:8080/swagger-ui.html | — |
| OpenAPI JSON | http://localhost:8080/v3/api-docs | — |
| Keycloak | http://localhost:8081 | `admin` / `admin` (consola) |
| MariaDB | `localhost:3307` | `choquequirao` / `choquequirao_2026` |
| SonarQube (perfil `qa`) | http://localhost:9000 | `admin` / `admin` (primer arranque) |

Usuarios de aplicación (realm `choquequirao`):

| Usuario | Password | Rol |
|---|---|---|
| `admin` | `Admin123*` | `ADMIN` |
| `recepcionista` | `Recepcion123*` | `RECEPCIONISTA` |

---

## 6. Convenciones de la arquitectura objetivo

### Backend

1. Un controlador nunca importa entidades JPA ni repositorios.
2. Los DTO son `record` inmutables; los mappers son clases dedicadas.
3. Toda operación de escritura vive en un servicio con `@Transactional`.
4. Las consultas dinámicas (calendario, disponibilidad, reportes y
   solapamientos) se implementan con `Specification<T>` y Criteria API.
5. Los errores se devuelven como `ProblemDetail`; los conflictos incluyen
   `habitacionesLibres`.
6. Las reglas RN01/RN02/RN03 se prueban con JUnit 5 + Mockito y se miden con
   JaCoCo (> 80 %).

### Frontend

1. `features/` y `layout/` no inyectan `HttpClient` ni servicios generados.
2. Toda llamada HTTP pasa por `core/api-generated` y de ahí a una facade.
3. Las facades exponen `signal`/`computed` y métodos de acción; las vistas solo
   leen señales y disparan acciones.
4. Los interceptores funcionales cubren Bearer, carga global y errores
   401/403/409.
5. La cobertura se genera en `lcov.info` (> 80 %).

---

## 7. Checklist del plan de refactorización

- [x] **Fase 1** — Monorepo, MariaDB 11, Keycloak 26, perfil `qa`, mapa de migración.
- [x] **Fase 2** — Backend en 5 capas + Criteria API + tests JaCoCo > 80 %.
  - Backend Spring Boot 3.5 · Java 21 · Maven; capas `controller`, `dto`,
    `mapper`, `service`, `repository`, `specification`.
  - Criteria API (`ReservaSpecifications`) para solapamientos y disponibilidad.
  - JUnit 5 + Mockito + JaCoCo: 127 tests aprobados, cobertura de líneas
    **92.4 %** (> 80 %).
  - Verificado el 2026-12-01: `mvn -B test` → **BUILD SUCCESS**; SonarQube
    re-scan → **0 issues abiertos**.

- [x] **Fase 3** — Frontend en 4 capas + OpenAPI Generator + tests lcov > 80 %.
  - Angular 22 standalone + signals; capas `api-generated`, `interceptors`,
    `facades`, `features`/`layout`.
  - Cliente OpenAPI funcional generado desde el contrato del backend.
  - Vitest + `lcov.info`: 187 tests en 33 archivos, cobertura de líneas
    **93.66 %**, branches **91.69 %**, funciones **95.98 %**.

- [ ] **Fase 4** — SonarQube, K6, CI/CD y despliegue cloud + No-IP.
  - Escaneo SonarQube backend/frontend: **EXECUTION SUCCESS**, **0 issues
    abiertos**, Quality Gates **OK**, coberturas backend **92.4 %** y frontend
    **93.2 %**.
  - Scripts K6 de smoke/load/stress y **reporte detallado local**: `k6/` y
    `docs/REPORTE_K6.md` ✅.
  - Pendiente: workflows CI/CD con Quality Gate, `docker-compose.prod.yml` y
    guía AWS/Azure + No-IP.
