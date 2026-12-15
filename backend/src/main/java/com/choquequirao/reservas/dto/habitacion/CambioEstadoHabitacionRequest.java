package com.choquequirao.reservas.dto.habitacion;

import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import jakarta.validation.constraints.NotNull;

public record CambioEstadoHabitacionRequest(
        @NotNull(message = "El estado es obligatorio")
        EstadoHabitacion estado
) {
}
