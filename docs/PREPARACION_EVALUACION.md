# Preparación para la evaluación (20 puntos)

Rúbrica del docente:

| Criterio | Puntos |
|---|---|
| (3) Backend de acuerdo a la **arquitectura explicada en clases** | 3 |
| (3) **Uso de Criteria sobre JPA** para las consultas | 3 |
| (3) **Uso de predicados** sobre Criteria en JPA | 3 |
| (3) **Uso de OpenAPI** para la capa de consumo de endpoints de Angular | 3 |
| (8) **Explicación clara y fluida** de los casos presentados | 8 |

Este documento verifica cada punto contra el código real del proyecto y propone
qué decir, qué mostrar y qué preguntas esperar.

---

## 🧩 Criterio 1 (3 pts) — Backend con la arquitectura explicada en clases

### Arquitectura objetivo: capas estrictas (documentada en `docs/ESTRUCTURA.md`)

```text
backend/src/main/java/com/choquequirao/reservas/
├── controller/    # (capa 1) @RestController + OpenAPI; sin lógica de negocio
├── dto/           # (capa 2) records inmutables request/response; NUNCA entidades
├── service/       # (capa 3) negocio + @Transactional; RN01/RN02/RN03; PDF
├── repository/    # (capa 4) JpaRepository + JpaSpecificationExecutor
├── specification/ # (capa 5) JPA Criteria API
├── domain/        # entidades JPA + enums + validación
├── exception/     # excepciones de negocio
└── config/        # seguridad, OpenAPI, properties
```

**Flujo de una petición:** `controller` → `dto` → `service` → `repository` +
`specification` → `dto` ← entidad. La UI/HTTP **nunca** toca entidades JPA ni
repositorios directamente.

### Reglas de la arquitectura (cómo se cumple)

1. **Controller delgado.** Ejemplo `ReservaController`:
   `listar`, `obtener`, `crear`, `actualizar`, `confirmar`, `checkIn`, `checkOut`,
   `cancelar`. Solo valida entrada (`@Valid`, `@RequestParam`, `@PathVariable`,
   `@RequestBody`), llama al servicio y devuelve `ResponseEntity`. **Sin repositorios,
   sin entidades, sin reglas de negocio.**
2. **DTO.** `dto/` con `record`s inmutables (`CrearReservaRequest`,
   `ActualizarReservaRequest`, `ReservaResponse`, `HabitacionResponse`, ...).
   Las respuestas se construyen con `ReservaResponse.from(reserva)`.
   (Nota: `docs/ESTRUCTURA.md` menciona `mapper/**`, pero la implementación realiza
   el mapeo con factory `*::from` dentro de los DTO; no hay paquete `mapper/`.)
3. **Service.** `@Service`, `@RequiredArgsConstructor`, `@Transactional(readOnly = true)`
   por defecto, `@Transactional` en escritura. Reglas **RN01 / RN02 / RN03**, validación
   (`ValidadorFechas`), tarifa (`aplicarTarifa`), errores de dominio. Devuelve DTO.
4. **Repository.** Interfaces JPA sin lógica. `JpaRepository` + `JpaSpecificationExecutor`.
   `@EntityGraph`, `@Lock(PESSIMISTIC_WRITE)`. Sin servicios HTTP.
5. **Specification.** `ReservaSpecifications` (clase `final`, constructor privado,
   métodos `static` que devuelven `Specification<Reserva>`).
6. **Domain.** `@Entity`, enums con conjuntos (`ACTIVOS`, `QUE_OCUPAN`, `CON_INGRESO`),
   `jakarta.validation`.
7. **Errores.** `GlobalExceptionHandler` → `ProblemDetail` RFC 7807;
   `ConflictoReservaException` → **409** + `habitacionesLibres`; `ReglaNegocioException`;
   `RecursoNoEncontradoException`; `ConflictoException`.
8. **Spring Security.** OAuth2 Resource Server JWT; roles `ADMIN`/`RECEPCIONISTA`;
   `RN03/RF01` (ADMIN todo; RECEPCIONISTA sin tarifas ni reportes).

### Convenciones (sección 6 de `docs/ESTRUCTURA.md`)

- Un controlador nunca importa entidades JPA ni repositorios.
- DTO `record` inmutables; mapeo entidad↔DTO.
- Toda escritura en servicio con `@Transactional`.
- Consultas dinámicas con `Specification<T>` + Criteria API.
- Errores `ProblemDetail`; conflictos incluyen `habitacionesLibres`.
- RN01/RN02/RN03 probadas con JUnit 5 + Mockito; cobertura JaCoCo **> 80 %**.

### Qué decir

> "El backend sigue arquitectura por capas estricta, igual que en clase. Hay 5
> capas + dominio + excepción + config. El controlador es delgado y no conoce
> entidades ni repositorios; el negocio vive en `@Service @Transactional`; los DTO
> son records inmutables mapeados con `ReservaResponse.from`; el acceso a datos es
> JPA Spring Data; las consultas dinámicas usan Criteria con `Specification`."

### Qué mostrar

`ReservaController` · `ReservaService` · `ReservaRepository` · `ReservaSpecifications` ·
`ReservaResponse.from` · `GlobalExceptionHandler` · `docs/ESTRUCTURA.md`.

---

## 🗄 Criterio 2 (3 pts) — Uso de Criteria sobre JPA para las consultas

### Qué es JPA Criteria

API type-safe para construir consultas **en código Java** (no strings SQL/JPQL):
`jakarta.persistence.criteria.CriteriaBuilder`, `CriteriaQuery`, `Root`, `Predicate`.

### Cómo se integra con Spring Data JPA

`ReservaRepository extends JpaRepository<Reserva, Long>, JpaSpecificationExecutor<Reserva>`.
Con `JpaSpecificationExecutor` puedes pasar una `Specification<T>` a:
`findAll(spec, sort)`, `findOne(spec)`, `count(spec)`, `exists(spec)`.

### Patrón `Specification`

```java
public interface Specification<T> {
    Predicate toPredicate(Root<T> root, CriteriaQuery<?> query, CriteriaBuilder cb);
}
```

En el proyecto se usan **lambdas**; la clase `ReservaSpecifications` concentra
las reglas. Ejemplo RN01 (`ReservaSpecifications.solapamiento`):

```java
return (root, query, cb) -> cb.and(
        cb.equal(root.get("habitacion").get("id"), habitacionId),
        root.get("estado").in(EstadoReserva.ACTIVOS),
        cb.notEqual(root.get("id"), excluirId),
        cb.lessThan(root.get("fechaInicio"), fechaFin),
        cb.greaterThan(root.get("fechaFin"), fechaInicio));
```

Uso en el servicio (`ReservaService.verificarCruce`):

```java
var solapamiento = ReservaSpecifications.solapamiento(habitacionId, inicio, fin, excluirId);
long cruces = reservaRepository.count(solapamiento);   // <-- count(spec)
if (cruces > 0) throw new ConflictoReservaException(..., habitacionesLibres);
```

Y listado dinámico (`ReservaService.listar`):

```java
var spec = ReservaSpecifications.conFiltros(estado, habitacionId, desde, hasta);
return reservaRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "fechaInicio")) // findAll(spec, sort)
        .stream().map(ReservaResponse::from).toList();
```

### Criteria vs `@Query` JPQL (honesto)

El proyecto usa **Criteria/`Specification`** para los casos dinámicos (RN01 y
listado con filtros opcionales), que es justo donde JPQL string no escala. Coexisten
algunos `@Query` JPQL **estáticos** (`findParaCalendario`, `findParaReporte`,
`findDisponiblesEnRango`, `findByIdForUpdate`), además de `@EntityGraph`. La
pregunta "¿criteria sobre JPA para las consultas?" se responde mostrando
`JpaSpecificationExecutor`, `count(spec)`, `findAll(spec, sort)`, `ReservaSpecifications`.

### Qué decir

> "Consulto con JPA Criteria. `ReservaRepository` implementa
> `JpaSpecificationExecutor`. Construyo `Specification<Reserva>` en
> `ReservaSpecifications`. Para RN01 uso `count(spec)`. Para el listado uso
> `findAll(spec, sort)`. Es type-safe, sin concatenar strings; las condiciones
> opcionales se añaden solo si no son nulas."

### Qué mostrar

`JpaSpecificationExecutor`, `ReservaSpecifications`, `count`, `findAll`, `Sort`, SQL generado por Hibernate.

---

## 🔎 Criterio 3 (3 pts) — Uso de **predicados** sobre Criteria en JPA

### `jakarta.persistence.criteria.Predicate`

Un `Predicate` es una condición booleana de la cláusula `WHERE`. Se crean con
`CriteriaBuilder` (`cb`). Se combinan en árboles lógicos.

### Constructores de predicado (`CriteriaBuilder`)

- Igualdad/identidad: `cb.equal(a, b)`, `cb.notEqual(a, b)`, `root.get(...).in(...)`, `cb.isNull`, `cb.isNotNull`, `cb.isTrue`, `cb.isFalse`, `cb.isMember`, `cb.isEmpty`.
- Comparación: `cb.greaterThan`, `cb.greaterThanOrEqualTo`, `cb.lessThan`, `cb.lessThanOrEqualTo`, `cb.between`.
- Texto: `cb.like`, `cb.notLike`, `cb.lower`, `cb.upper`, `cb.concat`, `cb.substring`, `cb.trim`.
- **Lógicos:** `cb.and(Predicate...)`, `cb.and(List)`, `cb.or(Predicate...)`, `cb.not(Predicate)`, `cb.conjunction`, `cb.disjunction`.
- Multi-valor: `root.get("estado").in(EstadoReserva.ACTIVOS)`.
- `cb.parameter`, `cb.literal`, joins `root.join(...)`, `query.where(...)`, `query.groupBy`, `query.having`.

### En el proyecto (`conFiltros`)

```java
List<Predicate> predicates = new ArrayList<>();
if (estado != null)      predicates.add(cb.equal(root.get("estado"), estado));
if (habitacionId != null) predicates.add(cb.equal(root.get("habitacion").get("id"), habitacionId));
if (desde != null)       predicates.add(cb.greaterThanOrEqualTo(root.get("fechaFin"), desde));
if (hasta != null)       predicates.add(cb.lessThanOrEqualTo(root.get("fechaInicio"), hasta));
return cb.and(predicates.toArray(Predicate[]::new));   // <-- Predicate[] + and(...)
```

Y en `solapamiento`, una sola combinación `cb.and(...)` con varios `Predicate`
(`equal`, `notEqual`, `lessThan`, `greaterThan`, `in`).

### Puntos clave

- `cb.and(predicates.toArray(Predicate[]::new))` combina una lista dinámica (lista vacía = sin condiciones).
- `cb.and(p1, p2, p3, p4, p5)`.
- **AND semántico del solapamiento:** `existente.fechaInicio < nuevaFechaFin AND existente.fechaFin > nuevaFechaInicio`.
- `root.get("a").get("b")` navega relaciones (p.ej. `root.get("habitacion").get("id")`).
- Filtro opcional = **solo añadir** el `Predicate` si el parámetro no es `null`.

### Qué decir

> "Los predicados son las condiciones `WHERE` type-safe. Uso `CriteriaBuilder`
> para crearlos, los acumulo en un `List<Predicate>`, y los combino con
> `cb.and(...)` / `cb.or(...)`. En RN01 combino 5 predicados: habitación igual,
> estado `in(ACTIVOS)`, id `notEqual`, `fechaInicio < fin`, `fechaFin > inicio`.
> En el listado, los filtros opcionales se añaden solo si no son `null`."

### Qué mostrar

`jakarta.persistence.criteria.Predicate`, `cb.and`, `cb.or`, `cb.not`, `cb.equal`,
`cb.lessThan`, `cb.greaterThan`, `in`, `List<Predicate>`, `toArray(Predicate[]::new)`.

---

## 🌐 Criterio 4 (3 pts) — Uso de OpenAPI para la capa de consumo de endpoints de Angular

### Contract-first / API-first

El **contrato** es OpenAPI. El backend publica un documento OpenAPI; el frontend
**genera** el cliente HTTP Angular a partir de ese contrato (no se escribe HTTP a mano).

### Backend: springdoc-openapi, OpenAPI 3.0

`springdoc-openapi 2.8.17`; documento en `/v3/api-docs`, UI `/swagger-ui.html`.
`springdoc.api-docs.version=openapi_3_0`. Swagger UI ordena tags/operaciones.
DTO con anotaciones OpenAPI. → `OpenApiSpecGenerationTest` valida la generación.

### Generación del cliente: ng-openapi-gen v1.0.5

- Herramienta **ng-openapi-gen** (`ng-openapi-gen@1.0.5`), estilo **funcional**.
- Origen: `https://posope.codideep.com` (`OpenAPI → Angular` client generator; internamente `POST https://codideep-data.com:3000/generate`).
- Contract source: `http://localhost:8080/v3/api-docs`.
- Salida: `frontend/src/app/core/api-generated/` (marcado **"Code generated by ng-openapi-gen DO NOT EDIT"**):
- **Procedimiento exigido (posope, no CLI local):** descargar el JSON de
  `http://localhost:8080/v3/api-docs`, subirlo en **https://posope.codideep.com**
  con la versión de generador **v1.0.5**, descargar el cliente generado y ubicarlo
  en `frontend/src/app/core/api-generated/`. El cliente versionado en el repo es
  exactamente esa salida (cabeceras `Code generated by ng-openapi-gen DO NOT EDIT`
  en cada archivo); no se regenera con la CLI local de ng-openapi-gen.
- **Particularidad a mencionar si preguntan:** como el spec declara el content
  como comodín (`*/*`), el generador de posope emite los endpoints con
  `responseType: 'blob'`. La capa de servicios adapta esa respuesta a JSON
  tipado con `cuerpoJson()` (`core/services/api-mappers.ts`), que parsea el
  `Blob` a JSON y deja pasar valores ya parseados; el único endpoint que sí
  debe ser blob es la descarga del PDF de reportes. Por eso los archivos
  generados **no se editan a mano**: la adaptación vive en `core/services`.
  - `api/api.ts`, `api/functions.ts` (una función por endpoint, p.ej. `listar`, `crear`, `checkIn`, `checkOut`, `ocupacion`, `disponibles`, ...),
  - `api/api-configuration.ts`, `api/request-builder.ts`, `api/strict-http-response.ts`,
  - `api/models/` (modelos generados), `api/fn/<controller>/<op>.ts`.
- `provideApiConfiguration('')` → `rootUrl` vacío porque las rutas generadas ya incluyen `/api`.

### Cómo se consume (capa de consumo / services)

`core/services/*.service.ts` (`ReservaService`, `HabitacionService`, `HuespedService`,
`ReporteService`, `PerfilService`) **envuelven** las funciones generadas
(`import * as api from '../api-generated/api/functions'`), inyectan `HttpClient` +
`ApiConfiguration`, y mapean respuestas con `core/services/api-mappers.ts`
(`mapReserva`, `mapCalendario`, ...), normalizando opcionales del cliente generado a
modelos estrictos del dominio (`core/models.ts`).

Ejemplo `ReservaService.crear`:

```ts
return api.crear(this.http, this.config.rootUrl, { body: request })
          .pipe(map((r) => mapReserva(r.body ?? {})));
```

### Arquitectura de 4 capas (frontend) y `docs/ESTRUCTURA.md`

```text
core/api-generated/   # capa services (OpenAPI)        ── generado
core/interceptors/    # Bearer, loading, errores       ── funcionales
core/facades/         # lógica de negocio + signals     ── Angular Signals
features/ + layout/   # vistas standalone (solo presentación)
```

- **Interceptores** (`app.config.ts`): `withInterceptors([includeBearerTokenInterceptor, loadingInterceptor, errorInterceptor])`; `includeBearerTokenInterceptor` (keycloak-angular) + `INCLUDE_BEARER_TOKEN_INTERCEPTOR_CONFIG` urlPattern `/\/api(\/.*)?$/i`; Keycloak `login-required` + PKCE S256 + `aud=choquequirao-backend`.
- **Facades** (`ReservasFacade`, `HabitacionesFacade`, `HuespedesFacade`, `CalendarioFacade`, `ReportesFacade`): exponen `signal`/`computed` + acciones; vistas no inyectan `HttpClient` ni servicios generados.
- **Vistas** solo presentación; **guards** de auth/rol.

### Qué decir

> "OpenAPI es el contrato único. springdoc publica `/v3/api-docs` en OpenAPI 3.0;
> con ng-openapi-gen v1.0.5 genero `core/api-generated`. No escribo HTTP a mano:
> hay funciones por endpoint + `RequestBuilder` + `ApiConfiguration`. Una capa
> `core/services` las envuelve y mapea con `api-mappers` a modelos estrictos; sobre
> eso van interceptores (Bearer/loading/errores) y facades con signals; las vistas
> no tocan `HttpClient`. Para regenerar, se re-ejecuta ng-openapi-gen contra
> `/v3/api-docs`."

### Qué mostrar

`/v3/api-docs`, `swagger-ui`, `springdoc`, `ng-openapi-gen`, `posope.codideep.com`,
`core/api-generated`, `functions.ts`, `ApiConfiguration`, `RequestBuilder`,
`core/services`, `api-mappers.ts`, `app.config.ts`, `facades`, `interceptors`.

---

## 🎤 Criterio 5 (8 pts) — Explicación clara y fluida de los casos presentados

### Estructura recomendada para cada caso (método fluido)

1. **Objetivo / requisito:** ¿qué se pedía? (RF/RN).
2. **Problema detectado:** el bug o necesidad.
3. **Diagnóstico:** causa raíz.
4. **Solución:** qué se implementó, en qué capa, con qué patrón.
5. **Código clave:** citar archivo + fragmento real.
6. **Criteria + Predicados:** mostrar `Specification`/`Predicate`.
7. **OpenAPI / frontend:** si aplica, consumo Angular.
8. **Evidencia:** tests + resultados reales (SonarQube/K6).

### Glosario corto (usa estos términos con precisión)

- **Arquitectura por capas / 5 capas:** separación responsabilidades, contratos entre capas, no saltar capas.
- **DTO vs entidad:** DTO `record` inmutable vs `@Entity` JPA; nunca exponer entidades.
- **Spring Data JPA:** `JpaRepository`, `JpaSpecificationExecutor`.
- **JPA Criteria API:** construcción type-safe de queries; `Root`, `CriteriaQuery`, `CriteriaBuilder`.
- **Specification:** `Predicate toPredicate(root, query, cb)`.
- **Predicate:** condición `WHERE`; `and`/`or`/`not`, `equal`, `in`, `lessThan`, `greaterThan`.
- **@Transactional:** unidad de trabajo; `readOnly`; aislamiento; bloqueo pesimista.
- **PESSIMISTIC_WRITE:** `LockModeType.PESSIMISTIC_WRITE`, `SELECT ... FOR UPDATE`.
- **RN01/RN02/RN03**, **RF04/RF05/RF06**.
- **ProblemDetail (RFC 7807)**, **409 Conflict** + `habitacionesLibres`.
- **OpenAPI / springdoc / ng-openapi-gen**, `/v3/api-docs`, contract-first.
- **Angular standalone + signals**, facades, interceptores funcionales.

---

## 🧪 Caso principal (Case Study A) — El bug de duplicación de reservas (RN01)

### Qué es el bug original

Una **reserva duplicada / solapada sobre la misma habitación en fechas que se cruzan**
(o la misma habitación reservada dos veces en el mismo rango) provoca doble venta y
choque operativo. La versión inicial no impedía que una reserva activa existente se
cruzara con otra; el problema no se resolvía "bloqueando toda la habitación para
siempre", sino **solo cuando los rangos de fechas se solapan**.

### Regla de negocio (RN01)

> **Cero cruces.** Una habitación no puede tener dos reservas activas que se solapen.
> Solapamiento de **intervalos semiabiertos `[inicio, fin)`**:
> `existente.fechaInicio < nuevaFechaFin AND existente.fechaFin > nuevaFechaInicio`.
> Estados que bloquean: `CONFIRMADA`, `PENDIENTE_PAGO`, `CHECK_IN` (`EstadoReserva.ACTIVOS`).
> `CHECK_OUT` y `CANCELADA` **no** bloquean. **Reservas contiguas ("back-to-back") se permiten** (`fin == inicio` no es cruce).

### Solución implementada (capa por capa)

1. **specification:** `ReservaSpecifications.solapamiento(...)` construye los predicados.
2. **repository:** `JpaSpecificationExecutor.count(solapamiento)`.
3. **service (`ReservaService.crear` / `actualizar`):**
   `@Transactional`, `bloquearHabitacion(...)` (`@Lock(PESSIMISTIC_WRITE)` `findByIdForUpdate`),
   valida `validarHabitacionReservable`, `verificarCruce(...)`, persiste, `aplicarTarifa`, devuelve DTO.
   - En **crear**, `excluirId = -1` (SIN_EXCLUIR).
   - En **actualizar**, `excluirId = id` (no colisiona consigo misma).
4. **error:** `ConflictoReservaException` → `GlobalExceptionHandler` → **HTTP 409** + `habitacionesLibres` (alternativas calculadas con `findDisponiblesEnRango`).
5. **concurrencia:** bloqueo pesimista de la habitación + `@Transactional` serializa creaciones concurrentes sobre la misma habitación.
6. **frontend:** el formulario muestra `/api/habitaciones/disponibles`, recarga al cambiar fechas, trata el **409** y ofrece `habitacionesLibres`; no reserva dos veces.

### Semántica de intervalos `[inicio, fin)`

- `existente.fechaInicio < nuevaFechaFin` (inicio exclusivo en el borde superior del existente).
- `existente.fechaFin > nuevaFechaInicio`.
- `nuevaFechaFin > nuevaFechaInicio` validado (`ValidadorFechas`); máximo `MAX_NOCHES_RESERVA=365`.
- Back-to-back permitido: `[1-6, 4-6)` + `[4-6, 7-6)` no se cruza porque `fechaFin == fechaInicio` no satisface `existente.fechaFin > nuevaFechaInicio` (estricto).

### Caso principal presentable (guion fluido)

> "RN01: no se puede reservar dos veces la misma habitación si los rangos se cruzan.
> En `ReservaService.crear/actualizar`, dentro de una transacción, primero bloqueo la
> habitación con `findByIdForUpdate` (`PESSIMISTIC_WRITE`). Luego, con JPA Criteria,
> `ReservaSpecifications.solapamiento(habitacionId, inicio, fin, excluirId)` construye
> cinco `Predicate`s — habitación igual, estado `in(ACTIVOS)`, id `notEqual`, `fechaInicio
> < fin`, `fechaFin > inicio` — combinados con `cb.and`. `reservaRepository.count(spec)`
> devuelve el número de cruces; si es > 0 lanzo `ConflictoReservaException` que el
> `GlobalExceptionHandler` mapea a **409** con `habitacionesLibres`. En edición excluyo
> la propia reserva. Intervalo `[inicio, fin)`, `CHECK_OUT`/`CANCELADA` no bloquean,
> contiguas permitidas. El bloqueo pesimista + `@Transactional` evita la carrera."

### Evidencia

- `ValidadorFechasTest`, `ReservaServiceTest` (incl. `verificarCruce`, `excluirId`), `ReservaRepositoryTest` (RN01 + `conFiltros`, `solapamiento`), `ReservaControllerSecurityTest`, `GlobalExceptionHandlerTest`, `DtoMappingTest`.
- Frontend `ReservaFormComponent` + `ReservasFacade` + 409 handling; tests Vitest.
- Backend 127 tests ✅ · Frontend 187 tests ✅.

---

## 🧪 Caso B — Listado de reservas con filtros dinámicos (Criteria + Predicados)

**Escenario:** listar reservas con filtros opcionales `estado`, `habitacionId`, `desde`, `hasta`.
**Solución:** `ReservaSpecifications.conFiltros(...)`. Se crea `List<Predicate>`; se añade
cada condición **solo si el parámetro no es `null`**; se devuelve `cb.and(...)`. `lista
vacía` → sin restricciones. `desde` ⇒ `fechaFin >= desde`; `hasta` ⇒ `fechaInicio <= hasta`
(rango que se cruza). `findAll(spec, Sort DESC fechaInicio)` + `@EntityGraph`. `controller`
recibe `@RequestParam(required=false)`. **Contraste con JPQL:** no se concatenan strings.

## 🧪 Caso C — Check-in / Check-out (RF05 + RN02) + bloqueo

`checkIn`: reserva `CONFIRMADA`→`CHECK_IN`, habitación→`OCUPADA`; rechaza `MANTENIMIENTO`.
`checkOut`: `CHECK_IN`→`CHECK_OUT`, habitación→**`LIMPIEZA` automáticamente** (RN02).
`confirmar`: `PENDIENTE_PAGO`→`CONFIRMADA`. `cancelar`. `buscarReservaBloqueada` +
`findByIdForUpdate` (`PESSIMISTIC_WRITE`) evita doble check-in/check-out concurrente.
Edición prohibida tras `CHECK_IN`/`CHECK_OUT`/`CANCELADA`. Tarifa snapshot `precioPorNoche`
+ `total` al reservar.

## 🧪 Caso D — Consumo de un endpoint vía OpenAPI en Angular

**Crear reserva end-to-end.** Backend `POST /api/reservas` (`@Valid CrearReservaRequest`)
→ springdoc lo publica en `/v3/api-docs` → ng-openapi-gen genera `api.crear(http, rootUrl,
{ body })` en `core/api-generated/api/functions` → `ReservaService.crear` envuelve y mapea
`mapReserva(r.body ?? {})` → `ReservasFacade.crear` (business, signals) → vista
`ReservaFormComponent` valida form y dispara acción → interceptores: `includeBearerTokenInterceptor`
añade `Authorization: Bearer <JWT>`, `loadingInterceptor`, `errorInterceptor` → en error
**409** se leen `habitacionesLibres`. La vista **no** conoce URLs ni `HttpClient`.

---

## 🎯 Preguntas que tu docente probablemente te hará (con respuesta corta)

**Arquitectura**
1. *¿Cuántas capas tiene tu backend y cómo se comunican?* → 5 capas + dominio/excepción/config; controller→dto→service→repository+specification→dto; no se saltan capas; el controller no ve entidades ni repositorios.
2. *¿Dónde está la lógica de negocio?* → `@Service @Transactional`, no en controller ni en DTO.
3. *¿Por qué DTO y no exponer entidades?* → desacoplar API de persistencia; inmutabilidad; `ProblemDetail`; records; `ReservaResponse.from`.
4. *¿Qué hace `GlobalExceptionHandler`?* → mapea excepciones a `ProblemDetail`/HTTP; 409 + `habitacionesLibres`.
5. *RN01/RN02/RN03, RF04/RF05/RF06* → RN01 no cruce; RN02 checkout→LIMPIEZA; RN03/RF01 ADMIN vs RECEPCIONISTA; RF04/RF05 reservas/check-in; RF06 reporte PDF/JSON.

**Criteria JPA**
6. *¿Qué es JPA Criteria API?* → construcción type-safe de queries; `Root`, `CriteriaQuery`, `CriteriaBuilder`, `Predicate`.
7. *¿Qué es `Specification` y `JpaSpecificationExecutor`?* → `Predicate toPredicate(root, query, cb)`; `count`, `findAll`, `findOne`, `exists`.
8. *¿Criteria vs `@Query` JPQL?* → dinámico type-safe vs JPQL estático; uso criteria para RN01 + filtros; `@Query` para casos fijos.
9. *¿Dónde se usan `count` / `findAll`?* → `count(solapamiento)` RN01; `findAll(conFiltros, sort)` listado.

**Predicados**
10. *¿Qué es `Predicate`?* → condición WHERE; `jakarta.persistence.criteria.Predicate`.
11. *¿Cómo combinas predicados?* → `cb.and`, `cb.or`, `cb.not`, `conjunction/disjunction`, lista + `toArray`.
12. *¿Qué constructores usas?* → `equal`, `notEqual`, `lessThan`, `greaterThan`, `greaterThanOrEqualTo`, `lessThanOrEqualTo`, `in`, `isNull`, `like`, `between`, `root.get(...).get(...)`.
13. *¿Cómo modelas filtros opcionales?* → `if (param != null) predicates.add(...)`.
14. *¿La lógica del solapamiento?* → `fechaInicio < nuevaFechaFin AND fechaFin > nuevaFechaInicio`.

**OpenAPI Angular**
15. *¿Cómo generas el cliente?* → springdoc `/v3/api-docs` OpenAPI 3.0 → ng-openapi-gen v1.0.5 → `core/api-generated`.
16. *¿Capa de consumo en 4 capas?* → `api-generated` → `interceptors` → `facades` → `features/layout`.
17. *¿Qué hacen los interceptores?* → `includeBearerTokenInterceptor`, `loadingInterceptor`, `errorInterceptor`.
18. *¿Mapeo generated→dominio?* → `api-mappers`, modelos estrictos, `?? {}` / `?? []`.
19. *¿rootUrl?* → `provideApiConfiguration('')`; rutas generadas incluyen `/api`.

**Calidad**
20. *¿Cobertura / SonarQube?* → backend 127 tests, JaCoCo >80%, **SonarQube 0 issues**, Quality Gates OK, frontend 187 tests, coverage >80%.
21. *¿Rendimiento?* → K6 smoke/load/stress (`docs/REPORTE_K6.md`) local, PASS.

---

## ✅ Checklist antes de entrar

- [ ] Saber nombrar las **5 capas** + dominio/excepción/config y **no saltar** capas.
- [ ] Saber que controller es **delgado**, sin entidades/repositorios; **DTO record**; `@Transactional`.
- [ ] Saber **Criteria API** + **`Specification`** + **`JpaSpecificationExecutor`**.
- [ ] Saber **`Predicate`** + `CriteriaBuilder` + `cb.and/or/not` + `equal/in/lessThan/greaterThan`.
- [ ] Saber **RN01** con intervalo **`[inicio, fin)`** + **`fechaInicio < fin AND fechaFin > inicio`** + `ACTIVOS` + `excluirId` + **409 + habitacionesLibres** + **bloqueo pesimista**.
- [ ] Saber **OpenAPI** + springdoc + **ng-openapi-gen** + `core/api-generated` + `core/services` + `api-mappers` + **facades** + **interceptors** + **4 capas**.
- [ ] Tener a mano archivos: `ReservaService`, `ReservaController`, `ReservaSpecifications`, `ReservaRepository`, `ReservaResponse`, `GlobalExceptionHandler`, `ReservaService` (TS), `app.config.ts`, `docs/ESTRUCTURA.md`, `docs/REPORTE_K6.md`.
- [ ] Preparar **2 casos** con datos concretos y un flujo end-to-end.

---

## 📚 Fuentes dentro del repo

`docs/ESTRUCTURA.md`, `docs/REPORTE_K6.md`, `README.md`, `backend/.../ReservaService.java`,
`ReservaController.java`, `ReservaRepository.java`, `specification/ReservaSpecifications.java`,
`dto/reserva/ReservaResponse.java`, `controller/GlobalExceptionHandler.java`,
`domain/enums/EstadoReserva.java`, `repository/HabitacionRepository.java`,
`frontend/src/app/app.config.ts`, `core/api-generated/`, `core/services/`,
`core/services/api-mappers.ts`, `core/facades/`, `core/interceptors/`.

---

## 🎯 Rúbrica de hoy — guion rápido (ejecución real 2026-12-15)

Cifras verificadas hoy en esta máquina (K6 v2.4.0, stack Docker local). Para cada
criterio: **qué mostrar → qué decir → pregunta probable**.

### 1) K6: usuarios concurrentes con respuesta ≤ 3 s

**Mostrar:** `docs/REPORTE_K6.md` §13 · scripts `k6/smoke/smoke.js`, `k6/load/load.js`,
`k6/stress/stress.js`, helper `k6/helpers/auth.js` · JSON crudo `k6/results/*-20261215.json`.

**Decir:**
> "Cada usuario virtual (VU) representa un recepcionista: se autentica contra Keycloak
> y consulta la API, con pausa entre peticiones. Corrí tres perfiles: smoke de
> saneamiento (1 VU), load sostenido (5 VU por 7 minutos) y stress con rampa
> 10→30→50 VU buscando el punto de quiebre. Resultado: a 50 usuarios concurrentes, el
> p95 de la API es de 6 ms; incluso contando la emisión del token por iteración, el
> p95 es 960 ms y el máximo 1368 ms — ninguna de las 16 208 peticiones pasó los
> 3 segundos ni falló (0 %). Conclusión: el sistema soporta al menos 50 usuarios
> concurrentes con respuesta ≤ 3 s; el cuello observable es Keycloak emitiendo
> tokens, no la API de negocio."

**Preguntas probables:**
- *¿Qué es p95?* El 95 % de las peticiones respondió en ese tiempo o menos; el 5 % restante fue más lento (por eso también reporto el máximo).
- *¿Por qué piden token en cada iteración?* Es el peor caso (stricto): la SPA real reutiliza el JWT ~5 minutos; aun así se cumple el ≤ 3 s.
- *¿Encontraron el quiebre?* No dentro del rango probado (hasta 50 VU, 0 % errores); el siguiente paso sería extender la rampa a 100+ VU.
- *¿Entorno?* Local con Docker Compose (misma máquina ejecuta K6 y el stack); válido como evidencia relativa, no como benchmark de producción.

### 2) Primer prototipo funcional: validaciones de lógica y datos (core)

**Mostrar (en vivo, `http://localhost:4200`):** crear una reserva y otra solapada en
la misma habitación/fechas → **409** con habitaciones libres sugeridas; check-in →
habitación `OCUPADA`; check-out → habitación `LIMPIEZA`; DNI duplicado → error;
con `recepcionista` no existe el módulo Reportes (403 en API).

**Decir:**
> "Las validaciones están en tres niveles. En base de datos: DNI único y claves
> foráneas. En la capa de servicio (el core): RN01 anti-solapamiento con Criteria y
> bloqueo pesimista de la habitación dentro de la transacción —si hay cruce,
> HTTP 409 con las habitaciones libres—; RN02 con check-out automático a LIMPIEZA;
> máquina de estados (solo se confirma desde PENDIENTE_PAGO, solo se hace check-in
> desde CONFIRMADA, solo se cancelan reservas vivas); validación de fechas
> (salida mayor que entrada, máx. 365 noches) y tarifa congelada al reservar. En la
> API: DTOs con Bean Validation y errores RFC 7807 (`ProblemDetail`). El frontend
> espeja esas reglas con formularios reactivos. Backend: 127 tests; frontend: 204."

**Pregunta probable:** *¿Qué pasa si dos recepcionistas reservan la misma habitación
a la vez?* → El bloqueo pesimista `PESSIMISTIC_WRITE` + `@Transactional` serializa
la creación sobre esa habitación; la segunda transacción ve el cruce y recibe 409.

### 3) Historial de commits (funcionalidades pequeñas, bien descritas)

**Mostrar:** `git log --oneline` y `git show --stat <hash>` de un par de commits.

**Decir:**
> "El historial está organizado por funcionalidad pequeña, con formato
> `tipo(área): descripción`: una base de infraestructura (Docker/MariaDB/Keycloak),
> el backend con las reglas RN01/RN02, la base del frontend (cliente posope/OpenAPI +
> facades), el tema visual PrimeNG y luego un commit por panel (calendario, reservas,
> habitaciones, huéspedes, reportes, dashboard), más K6 y documentación. Ningún
> commit mezcla preocupaciones: cada mensaje describe la acción realizada y cada
> cambio se puede revisar o revertir por separado. El `.env` con secretos está
> excluido con `.gitignore`."

**Pregunta probable:** *¿Por qué tantos commits?* → Revisión por funcionalidad,
trazabilidad requisito↔código y rollback granular sin afectar el resto del sistema.

### 4) Coverage > 80 % en SonarQube (backend y frontend)

**Mostrar:** `http://localhost:9000/dashboard?id=choquequirao-backend` y
`...?id=choquequirao-frontend` (login `admin` / `Admin123*`): Quality Gate en verde.

**Decir:**
> "El análisis se alimenta de la cobertura real de las pruebas: en backend,
> `mvn test` genera el reporte JaCoCo (127 pruebas); en frontend,
> `npm run test:coverage` genera el lcov (204 pruebas). Luego `sonar-scanner` en
> cada proyecto. Resultado de hoy: backend — Quality Gate OK, cobertura 92,4 %
> (líneas 94,3 %), 0 bugs/vulnerabilidades/smells. Frontend — Quality Gate OK,
> cobertura global 94,2 % (líneas 95,7 %, ramas 91,6 %, código nuevo 88,8 %),
> 0 issues. Ambas superan el 80 % exigido."

**Preguntas probables:**
- *¿Qué es un Quality Gate?* Un conjunto de condiciones (ratings del código nuevo en A, cobertura del código nuevo ≥ 80 %, duplicación < 3 %); si alguna falla, el Gate queda en ERROR.
- *¿Por qué el frontend marcó ERROR en un primer escaneo?* El rediseño reciente agregó métodos nuevos sin pruebas (`new_coverage` 67,1 %); se agregaron pruebas para esos métodos y el tema de configuración se excluye igual que `app.config.ts`: re-escaneo → 88,8 % y Gate OK.
