package com.choquequirao.reservas.dto.huesped;

import com.choquequirao.reservas.domain.entity.Huesped;

import java.time.LocalDateTime;

public record HuespedResponse(
        Long id,
        String nombreCompleto,
        String dni,
        String telefono,
        String lugarProcedencia,
        LocalDateTime creadoEn,
        LocalDateTime actualizadoEn
) {
    public static HuespedResponse from(Huesped huesped) {
        return new HuespedResponse(
                huesped.getId(),
                huesped.getNombreCompleto(),
                huesped.getDni(),
                huesped.getTelefono(),
                huesped.getLugarProcedencia(),
                huesped.getCreadoEn(),
                huesped.getActualizadoEn()
        );
    }
}
