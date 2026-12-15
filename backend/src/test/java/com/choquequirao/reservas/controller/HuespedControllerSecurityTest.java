package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.SecurityConfig;
import com.choquequirao.reservas.service.HuespedService;
import com.choquequirao.reservas.dto.huesped.HuespedResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = HuespedController.class)
@Import({SecurityConfig.class, TestSecurityProperties.class})
class HuespedControllerSecurityTest {

    private static final String JSON_HUESPED = """
            {"nombreCompleto":"Ana Pérez","dni":"12345678","telefono":"987654321","lugarProcedencia":"Cusco"}
            """;

    private static final String JSON_INVALIDO = """
            {"nombreCompleto":"","dni":"123","telefono":"x","lugarProcedencia":""}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private HuespedService huespedService;

    @Test
    @DisplayName("Listar huéspedes devuelve 200")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void listarHuespedes() throws Exception {
        when(huespedService.listar(isNull())).thenReturn(List.of(huesped(1L)));

        mockMvc.perform(get("/api/huespedes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].dni").value("12345678"));
    }

    @Test
    @DisplayName("Listar con búsqueda la pasa al servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void listarConBusqueda() throws Exception {
        when(huespedService.listar("ana")).thenReturn(List.of(huesped(1L)));

        mockMvc.perform(get("/api/huespedes").param("q", "ana"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Obtener un huésped devuelve 200")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void obtenerHuesped() throws Exception {
        when(huespedService.obtener(1L)).thenReturn(huesped(1L));

        mockMvc.perform(get("/api/huespedes/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @DisplayName("Crear un huésped devuelve 201")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void crearHuesped() throws Exception {
        when(huespedService.crear(any())).thenReturn(huesped(1L));

        mockMvc.perform(post("/api/huespedes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_HUESPED))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @DisplayName("Crear con datos inválidos devuelve 400 y no llama al servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void crearHuespedInvalido() throws Exception {
        mockMvc.perform(post("/api/huespedes")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_INVALIDO))
                .andExpect(status().isBadRequest());

        verify(huespedService, never()).crear(any());
    }

    @Test
    @DisplayName("Actualizar un huésped devuelve 200")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void actualizarHuesped() throws Exception {
        when(huespedService.actualizar(eq(1L), any())).thenReturn(huesped(1L));

        mockMvc.perform(put("/api/huespedes/1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_HUESPED))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    @DisplayName("Eliminar un huésped devuelve 204")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void eliminarHuesped() throws Exception {
        mockMvc.perform(delete("/api/huespedes/1"))
                .andExpect(status().isNoContent());

        verify(huespedService).eliminar(1L);
    }

    @Test
    @DisplayName("Sin autenticación devuelve 401")
    void sinAutenticacionDevuelve401() throws Exception {
        mockMvc.perform(get("/api/huespedes"))
                .andExpect(status().isUnauthorized());
    }

    private HuespedResponse huesped(Long id) {
        return new HuespedResponse(id, "Ana Pérez", "12345678", "987654321", "Cusco", null, null);
    }
}
