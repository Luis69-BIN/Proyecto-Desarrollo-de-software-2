package com.choquequirao.reservas.dto.habitacion;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record HabitacionResponse(
        Long id,
        String numero,
        TipoHabitacion tipo,
        BigDecimal precioPorNoche,
        EstadoHabitacion estado,
        LocalDateTime creadoEn,
        LocalDateTime actualizadoEn
) {
    public static HabitacionResponse from(Habitacion habitacion) {
        return new HabitacionResponse(
                habitacion.getId(),
                habitacion.getNumero(),
                habitacion.getTipo(),
                habitacion.getPrecioPorNoche(),
                habitacion.getEstado(),
                habitacion.getCreadoEn(),
                habitacion.getActualizadoEn()
        );
    }
}
