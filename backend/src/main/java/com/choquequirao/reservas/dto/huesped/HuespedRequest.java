package com.choquequirao.reservas.dto.huesped;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record HuespedRequest(

        @NotBlank(message = "El nombre completo es obligatorio")
        @Size(max = 120, message = "El nombre no puede superar 120 caracteres")
        String nombreCompleto,

        @NotBlank(message = "El DNI es obligatorio")
        @Pattern(regexp = "\\d{8}", message = "El DNI debe tener exactamente 8 dígitos")
        String dni,

        @NotBlank(message = "El teléfono es obligatorio")
        @Pattern(regexp = "^[0-9+()\\-\\s]{6,20}$", message = "El teléfono no es válido")
        String telefono,

        @NotBlank(message = "El lugar de procedencia es obligatorio")
        @Size(max = 120, message = "El lugar de procedencia no puede superar 120 caracteres")
        String lugarProcedencia
) {
}
