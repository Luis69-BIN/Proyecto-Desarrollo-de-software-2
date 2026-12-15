package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.SecurityConfig;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PerfilController.class)
@Import({SecurityConfig.class, TestSecurityProperties.class})
class PerfilControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("Devuelve el nombre, usuario y roles del token")
    void devuelvePerfilDelToken() throws Exception {
        mockMvc.perform(get("/api/perfil")
                        .with(jwt().jwt(token -> token
                                .claim("preferred_username", "admin")
                                .claim("name", "Administrador")
                                .claim("realm_access", java.util.Map.of("roles", List.of("admin", "recepcionista"))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("admin"))
                .andExpect(jsonPath("$.nombre").value("Administrador"))
                .andExpect(jsonPath("$.roles[0]").value("ADMIN"))
                .andExpect(jsonPath("$.roles[1]").value("RECEPCIONISTA"));
    }

    @Test
    @DisplayName("Usa el subject cuando no hay preferred_username ni name")
    void usaSubjectComoRespaldo() throws Exception {
        mockMvc.perform(get("/api/perfil")
                        .with(jwt().jwt(token -> token
                                .subject("servicio")
                                .claim("realm_access", java.util.Map.of("roles", List.of("admin"))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("servicio"))
                .andExpect(jsonPath("$.nombre").value("servicio"));
    }

    @Test
    @DisplayName("Sin realm_access devuelve roles vacíos")
    void sinRealmAccessDevuelveRolesVacios() throws Exception {
        mockMvc.perform(get("/api/perfil")
                        .with(jwt().jwt(token -> token
                                .claim("preferred_username", "admin")
                                .claim("name", "Administrador"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.roles").isEmpty());
    }

    @Test
    @DisplayName("Sin autenticación devuelve 401")
    void sinAutenticacionDevuelve401() throws Exception {
        mockMvc.perform(get("/api/perfil"))
                .andExpect(status().isUnauthorized());
    }
}
