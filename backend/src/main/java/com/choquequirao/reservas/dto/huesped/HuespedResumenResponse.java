package com.choquequirao.reservas.dto.huesped;

import com.choquequirao.reservas.domain.entity.Huesped;

public record HuespedResumenResponse(
        Long id,
        String nombreCompleto,
        String dni
) {
    public static HuespedResumenResponse from(Huesped huesped) {
        return new HuespedResumenResponse(
                huesped.getId(),
                huesped.getNombreCompleto(),
                huesped.getDni()
        );
    }
}
