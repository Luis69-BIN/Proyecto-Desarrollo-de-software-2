# Dashboard de Administrador — Propuesta de arquitectura (Opción 1)

> **Estado:** propuesta de diseño. **No se implementa nada.** No se modifica backend,
> base de datos, arquitectura, servicios, facades, interceptores ni componentes
> existentes. Lo que ya funciona sigue funcionando. La lógica, los backends de
> métricas y la persistencia se harán en una fase posterior.
>
> **Restricciones respetadas:** no se altera la arquitectura; no se toca backend ni
> BD ahora; **se omite pasarela de pagos en línea**; cobros/abonos **manuales/internos**;
> se deja preparada una **interfaz/servicio desacoplada** para futura pasarela.

---

## 0. Los 4 puntos que se respetan (para explicar sin complicaciones)

Esta propuesta **no puede romper** ni complicar los cuatro criterios que ya cumple tu
proyecto. Cada añadido futuro debe mantenerlos. Tu proyecto ya los cumple; esta
propuesta los refuerza.

| # | Criterio | Cómo se respeta en esta propuesta |
|---|---|---|
| **1** | **Backend con la arquitectura explicada en clases** (3 pts) | No se reestructura. Se mantienen las **5 capas** + dominio + excepción + config. El **Dashboard se alimenta** con un **read-model/proyección adicional**, sin convertir el controller en lógica ni exponer entidades. `controller → dto → service → repository + specification → dto`. |
| **2** | **Uso de Criteria sobre JPA para las consultas** (3 pts) | Las agregaciones propuestas se construyen con **JPA Criteria API** + `org.springframework.data.jpa.domain.Specification`, **no** con strings SQL/JPQL. `JpaSpecificationExecutor`. Estilo `ReservaSpecifications`. |
| **3** | **Uso de predicados sobre Criteria en JPA** (3 pts) | Los filtros (`establecimiento`, `fechaDesde`, `fechaHasta`, `estado`, `tipo`) se expresan como **`jakarta.persistence.criteria.Predicate`**, combinados con `CriteriaBuilder` (`cb.and`, `cb.or`, `cb.not`, `equal`, `in`, `between`, `lessThan`, `greaterThan`...). |
| **4** | **Uso de OpenAPI para la capa de consumo de endpoints de Angular** (3 pts) | Los DTO de métricas se publican en el contrato **OpenAPI** del backend (springdoc `/v3/api-docs`, OpenAPI 3.0) y el cliente Angular se **genera con ng-openapi-gen** en `core/api-generated`, envuelto por `core/services`, **facades** y **interceptores**. La vista no toca `HttpClient`. |

**Regla de oro:** la propuesta **solo añade**; no cambia lo existente; los 4 puntos
siguen intactos.

---

## 1. Arquitectura actual (no se modifica)

```text
BACKEND (5 capas + soporte)                 FRONTEND (4 capas)
controller/  → dto + service + exception    core/api-generated/  (OpenAPI / ng-openapi-gen)
dto/         records request/response       core/interceptors/   (Bearer, loading, errores)
service/     negocio + @Transactional       core/facades/        (signals, lógica de UI)
repository/  JpaRepository +                  features/ + layout/   (solo presentación)
             JpaSpecificationExecutor
specification/ Criteria API (Specification<Predicate>)
domain/      entidades + enums
exception/ + config/
```

`Reserva`, `Habitacion`, `Huesped`, `EstadoReserva.ACTIVOS`, `RN01/RN02/RN03`,
`ReservaSpecifications`, `JpaSpecificationExecutor`, `ProblemDetail`, `409 +
habitacionesLibres`, `@Transactional`, `@Lock(PESSIMISTIC_WRITE)`, springdoc +
ng-openapi-gen + `app.config.ts`, `provideApiConfiguration`, `app.routes.ts`,
`ShellComponent`, `rolesGuard('ADMIN')` — **todo sigue igual**.

---

## 2. Patrón propuesto: read-model de Dashboard (sin tocar módulos transaccionales)

Añadir **solo**, en una fase futura, una capa de **proyección/agregación**; **no**
se altera `ReservaService`, `HabitacionService`, `HuespedService`, `ReporteService`
ni entidades.

```text
(DashboardModule - futuro, no creado ahora)
dashboard-admin/
  controller/DashboardAdminController        // GET /api/dashboard/admin/metrics -> DTO
  dto/metrics/...                            // DTOs inmutables de métricas (OpenAPI)
  service/DashboardAdminService             // orquesta agregaciones (@Transactional readOnly)
  repository/                               // reusa JpaSpecificationExecutor; no nueva entidad
  specification/DashboardSpecifications     // Predicates por establecimiento/fechas/estado
```

- **No se crean entidades nuevas**; se agrega sobre `Reserva`, `Habitacion`, `Huesped`,
  (+ futuro `Comprobante`, `NotaVenta`, `Cobro`, `Compra`, `Gasto`, `Consumo`, `Producto`,
  `Establecimiento`) sin modificar las existentes.
- **Endpoint futuro** `GET /api/dashboard/admin/metrics?establecimientoId&fechaDesde&fechaHasta`
  → **`DashboardAdminMetricsResponse`** (DTO record). Admin-only (`hasRole('ADMIN')`).
- Sale en **OpenAPI** automáticamente (springdoc); Angular lo consume vía **ng-openapi-gen**.

---

## 3. Filtros históricos (reactive en UI; no backend ahora)

- **`establecimiento`** (`Oficina Principal`, ...).
- **`periodo`** (`Entre fechas`, ...).
- **`fechaDesde`** (`Fecha del`) · **`fechaHasta`** (`Fecha al`).

**Filtro común propuesto:** `(establecimientoId?, fechaDesde, fechaHasta)`. Todas las
consultas/agregaciones se restringen por estos filtros. (Hoy solo se reflejan en la
UI visual; sin llamar a backend.)

---

## 4. Consultas y agregaciones por bloque (Criteria + Predicados)

> Todo lo siguiente es **propuesta**; se construiría con **JPA Criteria** +
> `Specification` + `Predicate`, **no** con strings SQL. Nada se implementa ahora.

### 4.1 Filtro base propuesto (`DashboardSpecifications.baseFilter`)

```java
// PROPUESTA (no creada ahora)
public static Specification<Reserva> baseFilter(Long establecimientoId,
                                                LocalDate desde, LocalDate hasta) {
    return (root, query, cb) -> {
        List<Predicate> p = new ArrayList<>();
        if (establecimientoId != null) p.add(cb.equal(root.get("establecimiento").get("id"), establecimientoId));
        if (desde != null)  p.add(cb.greaterThanOrEqualTo(root.get("fechaFin"), desde));     // se cruza con el rango
        if (hasta != null)  p.add(cb.lessThanOrEqualTo(root.get("fechaInicio"), hasta));
        p.add(root.get("estado").in(EstadoReserva.QUE_OCUPAN));                              // estados que cuentan
        return cb.and(p.toArray(Predicate[]::new));
    };
}
```

**Predicados usados** (mismo estilo que `ReservaSpecifications`): `cb.equal`,
`cb.notEqual`, `cb.lessThan`, `cb.greaterThan`, `cb.greaterThanOrEqualTo`,
`cb.lessThanOrEqualTo`, `cb.and`, `cb.or`, `cb.not`, `root.get(...).in(...)`,
`List<Predicate>` + `toArray(Predicate[]::new)`, `root.get("a").get("b")`. No se
concatenan strings.

### 4.2 KPIs superiores (5 tarjetas)

| KPI | Agregación propuesta (Criteria `count`/`sum` + `GROUP BY`) |
|---|---|
| `CPE Emitidos` | `COUNT` comprobantes CPE emitidos (filtro base + `tipo=CPE`) |
| `Monto total comprobantes` | `SUM(total)` CPE emitidos |
| `Monto total notas de ventas` | `SUM(total)` notas de venta |
| `Monto total de ventas` | `SUM(total)` notas de venta + comprobantes |
| `Utilidad neta` | `Ingreso - Egreso` (con/sin gastos; ver §5) |

### 4.3 Bloques financieros / operativos

| Bloque | Métricas |
|---|---|
| **Notas de venta** | `Total Cobrado`, `Pendiente de cobro`, `Total` |
| **Comprobantes** | `Total Cobrado`, `Pendiente de cobro`, `Total` |
| **Ventas** | `Total notas de venta`, `Total comprobantes`, `Total` |
| **Balance** | `Totales`, `Total pagos` |
| **Utilidades/Ganancias** | `Ingreso`, `Egreso`, `Utilidad`; toggles `Considerar gastos`, `Filtrar por producto` |
| **Compras** | `Total percepciones`, `Total compras`, `Total` |

### 4.4 Top clientes

`GROUP BY cliente` + `ORDER BY SUM(total) DESC LIMIT N` → `#`, `Nombre`, `Transacciones`, `Total`, acción `Ver todo`.
`CriteriaQuery.groupBy`, `having`, `ORDER BY`, `count`.

### 4.5 Gráfica de Ventas (serie temporal)

`GROUP BY dia/mes` en rango → puntos `Total notas de venta`, `Total comprobantes`, `Total`.
`CriteriaBuilder.function('DATE_TRUNC'...)` / `EXTRACT`, `GROUP BY`, `ORDER BY`.

### 4.6 Cuadro anual **Ene–Dic**

`GROUP BY mes` en un año → `Mes`, `Ventas Sunat`, `Ventas internas`, `Compras + Gastos`.
12 filas fijas (Ene..Dic), relleno con ceros para meses sin datos. `EXTRACT(month...)` + `GROUP BY`.

---

## 5. Lógica de cálculo (explícita; **no implementada**)

```
noches            = DAYS.between(fin, inicio)                       // [inicio, fin), como tu RN01
totalReserva      = precioPorNoche * noches                         // snapshot
ingresoHotel      = totalReserva + Σ consumosExtras(estadía)
ingreso           = Σ ventas (notas + comprobantes) + ingresoHotel

totalCobrado      = Σ cobros + Σ abonos (MANUALES/INTERNOS)         // Efectivo, Transferencia,
                                                                    // Yape/Plin manual, POS físico
pendienteCobro    = total - totalCobrado                            // incluye 'Por cobrar al check-out'
total             = notasVenta.total + comprobantes.total

egreso            = Σ compras + Σ gastos (+ percepciones si aplica)
utilidadNeta      = ingreso - (egreso si ConsiderarGastos=true; 0 si false)
                    // 'Filtrar por producto' restringe ingreso/egreso a ese producto

ventasSunat       = ventas con comprobante CPE (Sunat)
ventasInternas    = notas de venta internas (no CPE)
comprasMasGastos  = compras + gastos del mes

CPE Emitidos              = count(CPE emitidos)
Monto total comprobantes  = Σ CPE.total
Monto total notas venta   = Σ notaVenta.total
Monto total ventas        = Σ totales
Balance.totales           = Σ totales
Balance.totalPagos        = Σ cobros + Σ pagos + Σ compras pagadas
compras.totalPercepciones = Σ percepciones
compras.totalCompras      = Σ compras.total
compras.total             = totalCompras + totalPercepciones
```

---

## 6. Vínculo con el módulo **Hoteles**

- **Habitaciones y categorías**; disponibilidad por fechas; reutiliza semántica
  **`[inicio, fin)`**, `habitaciones/disponibles`, **anti-solapamiento RN01** ya
  implementados con **Criteria `solapamiento`** + `count`.
- **Check-in / Check-out** con tu lógica real (**RN02**, `CONFIRMADA→CHECK_IN→CHECK_OUT`,
  habitación→`LIMPIEZA`, `confirmar`, `cancelar`, no editar tras check-in/out;
  `findByIdForUpdate` + `@Lock(PESSIMISTIC_WRITE)` + `@Transactional`).
- **Consumos extras en estadía** se suman a `ingresoHotel`.
- **Cierre de estadía** genera una **Nota de Venta** o **Comprobante** (reusa creación
  de reserva + emisión de documento); `total`, `totalCobrado`, `pendienteCobro`, estado
  y cliente **alimentan automáticamente** los 5 KPIs, 6 bloques, Top clientes, gráfica
  temporal y tabla anual Ene–Dic (filtrado por establecimiento + fechas).
- El total hotelero se integra como **una fuente más** del read-model; **no** se
  modifica el flujo hotelero existente ni se rompen los 4 puntos.

---

## 7. Cobros / abonos manuales — **OMITIR pasarela de pagos en línea**

**No** se integran pasarelas externas ahora. No se implementa "Generador link de Pago"
funcional. Cobros/abonos **manuales/internos**.

Métodos manuales propuestos: **Efectivo, Transferencia, Yape/Plin manual, POS físico,
Por cobrar al check-out**. Registro interno que afecta `Total Cobrado` / `Pendiente de cobro`.

### Interfaz/servicio desacoplada para **futura pasarela** (NO implementada ahora)

```java
// PROPUESTA (no creada ahora). El resto no se acopla a un proveedor.
public interface PaymentGateway {
    CobroResult crearCobro(CrearCobroRequest req);                 // futuro: pasarela en línea
    EstadoPago consultarEstado(String referenciaExterna);
    // sin implementar ahora; los cobros manuales siguen funcionando sin pasarela
}

public interface CobroService {
    Cobro registrarCobroManual(RegistrarCobroManual req);          // HOY: manual/interno
    Abono registrarAbono(RegistrarAbono req);
    // futuro: integrar PaymentGateway sin tocar métricas ni arquitectura
}
```

---

## 8. Capa de consumo Angular vía **OpenAPI** (respeta punto 4; no implementada ahora)

```text
backend springdoc  /v3/api-docs (OpenAPI 3.0)  →  ng-openapi-gen v1.0.5  →  core/api-generated
    → core/services/*.service.ts (envoltorio + api-mappers → modelos estrictos)
    → core/interceptors (includeBearerTokenInterceptor, loadingInterceptor, errorInterceptor)
    → core/facades/*Facade (signals + acciones; añadir DashboardAdminFacade)
    → features/dashboard-admin (vista solo presentación; botones sin lógica por ahora)
```

- **No se rompe** lo existente. Una `DashboardAdminFacade` futura consumiría el cliente
  **generado**; `rootUrl=''`; `provideApiConfiguration('')`; ruta `/dashboard-admin`.
- Hoy (si se añade la capa visual) sería **solo visual**; sin lógica; sin backend/DB.

---

## 9. Estructura de componentes UI propuesta (capa visual; **no implementada ahora**)

```text
features/dashboard-admin/                # standalone, @if/@for, signals
├── dashboard-admin                      # orquesta layout
├── components/
│   ├── dashboard-sidebar                # módulos (botones) + PWA "Instalar aplicación" + notificaciones + soporte
│   ├── dashboard-header                 # perfil "Administrador DEMO", notificaciones, instalar PWA
│   ├── dashboard-filters                # establecimiento / periodo / fechaDel / fechaAl + acciones (botones)
│   ├── kpi-card                         # tarjeta KPI reusable
│   ├── financial-card                   # Total Cobrado / Pendiente / Total / Ventas / Balance / Utilidades / Compras
│   ├── gains-card                       # Utilidades/Ganancias + toggles Considerar gastos / Filtrar por producto
│   ├── top-clients-table                # # / Nombre / Transacciones / Total + Ver todo
│   ├── sales-chart                      # gráfica por rango (serie temporal)
│   └── annual-table                     # Ene–Dic: Mes / Ventas Sunat / Ventas internas / Compras + Gastos
└── dashboard-admin.facade.ts            # (futuro) capa lógica; hoy no hay lógica
```

**Sidebar (módulos, botones):** Dashboard, Whatsapp, Ventas, POS, Tienda Virtual,
Productos/Servicios, Clientes, Proveedores, Compras, Inventario, Usuarios/Locales &
Series, Comprobantes avanzados, Reportes, Contabilidad, SIRE, Finanzas, Mis Pagos,
Configuración, Retención en el PDF, **Hoteles**, Trámite documentario, Suscripción
Servicios SAAS, Suscripción Escolar, Generador link de Pago.
*(Generador link de Pago queda como botón; sin pasarela en línea ahora.)*

**Mapeo a capas:** vista (`features/dashboard-admin`, solo presentación) → `DashboardAdminFacade`
→ `core/services` → `core/api-generated` → backend `DashboardAdminController` (futuro) →
`DashboardAdminService` → `JpaSpecificationExecutor` + `DashboardSpecifications` → dominio.
**No se salta ninguna capa**; se respetan los 4 puntos.

---

## 10. Confirmación de alcance

- ✅ **Opción 1 elegida:** propuesta de arquitectura de consultas/métricas + vínculo con **Hoteles**.
- ✅ **Capa visual añadida en frontend (opción 2, sin borrar nada):** `features/dashboard-admin/`
  (`DashboardAdminComponent`) + ruta `/dashboard-admin` (admin) + ítem de navegación. **Solo
  visual; botones sin lógica.** No se implementa lógica de métricas aún.
- ✅ **Respeta los 4 puntos** (backend por capas; **Criteria sobre JPA**; **predicados sobre Criteria**; **OpenAPI para consumo Angular**).
- ✅ **No se modifica** arquitectura, backend, base de datos, servicios ni componentes existentes; lo que ya funciona sigue funcionando.
- ✅ **No se toca backend ni BD** ahora.
- ✅ **Sin pasarela de pagos en línea**; cobros/abonos **manuales/internos**; **interfaz `PaymentGateway` desacoplada** preparada (no implementada).
- ✅ Todo queda listo para **explicar sin complicaciones** y para implementar lógica + BD + pasarela en una fase posterior.
- ✅ Frontend `npm run build` + `npm test` verdes (189 tests).
