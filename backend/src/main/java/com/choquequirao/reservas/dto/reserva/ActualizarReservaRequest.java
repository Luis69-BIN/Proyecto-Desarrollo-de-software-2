package com.choquequirao.reservas.dto.reserva;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ActualizarReservaRequest(

        @NotNull(message = "La habitación es obligatoria")
        Long habitacionId,

        @NotNull(message = "El huésped es obligatorio")
        Long huespedId,

        @NotNull(message = "La fecha de inicio es obligatoria")
        LocalDate fechaInicio,

        @NotNull(message = "La fecha de fin es obligatoria")
        LocalDate fechaFin,

        @Size(max = 500, message = "Las observaciones no pueden superar 500 caracteres")
        String observaciones
) {
}
