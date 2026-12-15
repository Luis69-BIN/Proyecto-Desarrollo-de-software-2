package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.dto.perfil.PerfilResponse;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/perfil")
public class PerfilController {

    @GetMapping
    public PerfilResponse perfil(@AuthenticationPrincipal Jwt jwt) {
        String claimUsuario = jwt.getClaimAsString("preferred_username");
        String username = claimUsuario != null ? claimUsuario : jwt.getSubject();
        String nombre = jwt.getClaimAsString("name");
        return new PerfilResponse(
                username,
                nombre != null ? nombre : username,
                roles(jwt));
    }

    private Set<String> roles(Jwt jwt) {
        Set<String> roles = new LinkedHashSet<>();
        Map<String, Object> realmAccess = jwt.getClaim("realm_access");
        if (realmAccess != null && realmAccess.get("roles") instanceof Collection<?> coleccion) {
            for (Object rol : coleccion) {
                if (rol != null) {
                    roles.add(rol.toString().toUpperCase());
                }
            }
        }
        return roles;
    }
}
