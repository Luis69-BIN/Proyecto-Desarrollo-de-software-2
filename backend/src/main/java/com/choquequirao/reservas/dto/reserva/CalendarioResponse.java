package com.choquequirao.reservas.dto.reserva;

import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;

import java.time.LocalDate;
import java.util.List;

/**
 * Payload de la grilla habitación × día que consume el frontend.
 * Incluye todas las habitaciones y las reservas no canceladas que tocan el rango.
 */
public record CalendarioResponse(
        LocalDate desde,
        LocalDate hasta,
        List<HabitacionResponse> habitaciones,
        List<ReservaResponse> reservas
) {
}
