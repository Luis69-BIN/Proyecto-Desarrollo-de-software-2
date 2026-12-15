package com.choquequirao.reservas.dto.reserva;

import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.dto.habitacion.HabitacionResumenResponse;
import com.choquequirao.reservas.dto.huesped.HuespedResumenResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

public record ReservaResponse(
        Long id,
        HabitacionResumenResponse habitacion,
        HuespedResumenResponse huesped,
        LocalDate fechaInicio,
        LocalDate fechaFin,
        long noches,
        EstadoReserva estado,
        BigDecimal precioPorNoche,
        BigDecimal total,
        String observaciones,
        LocalDateTime creadoEn,
        LocalDateTime actualizadoEn
) {
    public static ReservaResponse from(Reserva reserva) {
        long noches = ChronoUnit.DAYS.between(reserva.getFechaInicio(), reserva.getFechaFin());
        return new ReservaResponse(
                reserva.getId(),
                HabitacionResumenResponse.from(reserva.getHabitacion()),
                HuespedResumenResponse.from(reserva.getHuesped()),
                reserva.getFechaInicio(),
                reserva.getFechaFin(),
                noches,
                reserva.getEstado(),
                reserva.getPrecioPorNoche(),
                reserva.getTotal(),
                reserva.getObservaciones(),
                reserva.getCreadoEn(),
                reserva.getActualizadoEn()
        );
    }
}
