package com.choquequirao.reservas.domain.enums;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

public enum EstadoReserva {

    CONFIRMADA,
    PENDIENTE_PAGO,
    CHECK_IN,
    CHECK_OUT,
    CANCELADA;

    /** Estados que bloquean una nueva reserva sobre las mismas fechas (RN01). */
    public static final Set<EstadoReserva> ACTIVOS = Collections.unmodifiableSet(
            EnumSet.of(CONFIRMADA, PENDIENTE_PAGO, CHECK_IN));

    /** Estados que ocupan la habitación para el cálculo de ocupación. */
    public static final Set<EstadoReserva> QUE_OCUPAN = Collections.unmodifiableSet(
            EnumSet.of(CONFIRMADA, PENDIENTE_PAGO, CHECK_IN, CHECK_OUT));

    /** Estados que representan ingresos efectivos para el reporte financiero. */
    public static final Set<EstadoReserva> CON_INGRESO = Collections.unmodifiableSet(
            EnumSet.of(CONFIRMADA, CHECK_IN, CHECK_OUT));

    public boolean bloqueaDisponibilidad() {
        return ACTIVOS.contains(this);
    }

    public boolean cuentaComoIngreso() {
        return CON_INGRESO.contains(this);
    }
}
