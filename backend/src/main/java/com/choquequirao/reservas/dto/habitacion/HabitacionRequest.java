package com.choquequirao.reservas.dto.habitacion;

import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public record HabitacionRequest(

        @NotBlank(message = "El número de habitación es obligatorio")
        @Size(max = 10, message = "El número no puede superar 10 caracteres")
        String numero,

        @NotNull(message = "El tipo de habitación es obligatorio")
        TipoHabitacion tipo,

        @NotNull(message = "El precio por noche es obligatorio")
        @DecimalMin(value = "0.01", message = "El precio por noche debe ser mayor a 0")
        @Digits(integer = 8, fraction = 2, message = "El precio admite hasta 2 decimales")
        BigDecimal precioPorNoche,

        EstadoHabitacion estado
) {
}
