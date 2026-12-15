package com.choquequirao.reservas.service.reporte;

import com.choquequirao.reservas.domain.enums.EstadoReserva;

import java.math.BigDecimal;
import java.time.LocalDate;

public record DetalleReporte(
        Long reservaId,
        String huesped,
        String dni,
        String habitacion,
        LocalDate fechaInicio,
        LocalDate fechaFin,
        long nochesEnPeriodo,
        EstadoReserva estado,
        BigDecimal importe
) {
}
