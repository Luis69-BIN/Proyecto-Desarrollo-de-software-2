package com.choquequirao.reservas.domain.validation;

import com.choquequirao.reservas.exception.ReglaNegocioException;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

public final class ValidadorFechas {

    private ValidadorFechas() {
    }

    /**
     * Valida un rango semiabierto [inicio, fin) y devuelve la cantidad de noches.
     */
    public static long validar(LocalDate inicio, LocalDate fin, int maxNoches) {
        if (inicio == null || fin == null) {
            throw new ReglaNegocioException("Las fechas de inicio y fin son obligatorias");
        }
        if (!fin.isAfter(inicio)) {
            throw new ReglaNegocioException("La fecha de fin debe ser posterior a la fecha de inicio");
        }
        long noches = ChronoUnit.DAYS.between(inicio, fin);
        if (noches > maxNoches) {
            throw new ReglaNegocioException("El rango no puede superar " + maxNoches + " noches");
        }
        return noches;
    }
}
