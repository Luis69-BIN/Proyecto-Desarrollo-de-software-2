package com.choquequirao.reservas.dto.habitacion;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;

import java.math.BigDecimal;

public record HabitacionResumenResponse(
        Long id,
        String numero,
        TipoHabitacion tipo,
        BigDecimal precioPorNoche
) {
    public static HabitacionResumenResponse from(Habitacion habitacion) {
        return new HabitacionResumenResponse(
                habitacion.getId(),
                habitacion.getNumero(),
                habitacion.getTipo(),
                habitacion.getPrecioPorNoche()
        );
    }
}
