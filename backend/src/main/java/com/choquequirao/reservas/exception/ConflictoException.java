package com.choquequirao.reservas.exception;

/** Conflicto de estado o de datos (HTTP 409). */
public class ConflictoException extends RuntimeException {
    public ConflictoException(String message) {
        super(message);
    }
}
