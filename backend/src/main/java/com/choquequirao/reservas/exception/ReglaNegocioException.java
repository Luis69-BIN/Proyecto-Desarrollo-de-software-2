package com.choquequirao.reservas.exception;

/** Regla de negocio incumplida por los datos de entrada (HTTP 400). */
public class ReglaNegocioException extends RuntimeException {
    public ReglaNegocioException(String message) {
        super(message);
    }
}
