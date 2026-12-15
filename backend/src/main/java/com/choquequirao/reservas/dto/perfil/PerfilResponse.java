package com.choquequirao.reservas.dto.perfil;

import java.util.Set;

public record PerfilResponse(
        String username,
        String nombre,
        Set<String> roles
) {
}
