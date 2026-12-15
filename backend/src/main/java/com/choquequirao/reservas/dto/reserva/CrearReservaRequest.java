package com.choquequirao.reservas.dto.reserva;

import com.choquequirao.reservas.domain.enums.EstadoReserva;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record CrearReservaRequest(

        @NotNull(message = "La habitación es obligatoria")
        Long habitacionId,

        @NotNull(message = "El huésped es obligatorio")
        Long huespedId,

        @NotNull(message = "La fecha de inicio es obligatoria")
        LocalDate fechaInicio,

        @NotNull(message = "La fecha de fin es obligatoria")
        LocalDate fechaFin,

        /** Solo se admite CONFIRMADA o PENDIENTE_PAGO; por defecto CONFIRMADA. */
        EstadoReserva estadoInicial,

        @Size(max = 500, message = "Las observaciones no pueden superar 500 caracteres")
        String observaciones
) {
}
