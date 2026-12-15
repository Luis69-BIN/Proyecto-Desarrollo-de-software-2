package com.choquequirao.reservas.service.reporte;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record ReporteOcupacionData(
        LocalDate fechaInicio,
        LocalDate fechaFin,
        long totalHabitaciones,
        long nochesDisponibles,
        long nochesOcupadas,
        BigDecimal porcentajeOcupacion,
        BigDecimal ingresosTotales,
        List<DetalleReporte> detalles,
        LocalDateTime generadoEn,
        String generadoPor
) {
}
