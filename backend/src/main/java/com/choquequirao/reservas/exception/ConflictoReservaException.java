package com.choquequirao.reservas.exception;

import com.choquequirao.reservas.domain.entity.Habitacion;

import java.util.List;

/**
 * Cruce de fechas detectado por RN01. Además del mensaje, transporta las
 * habitaciones libres en el rango para que el cliente pueda ofrecer alternativas.
 */
public class ConflictoReservaException extends ConflictoException {

    private final transient List<Habitacion> habitacionesLibres;

    public ConflictoReservaException(String message, List<Habitacion> habitacionesLibres) {
        super(message);
        this.habitacionesLibres = List.copyOf(habitacionesLibres);
    }

    public List<Habitacion> getHabitacionesLibres() {
        return habitacionesLibres;
    }
}
