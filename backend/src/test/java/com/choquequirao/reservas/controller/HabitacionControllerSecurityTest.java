package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.SecurityConfig;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.service.HabitacionService;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = HabitacionController.class)
@Import({SecurityConfig.class, TestSecurityProperties.class})
class HabitacionControllerSecurityTest {

    private static final String JSON_HABITACION = """
            {"numero":"101","tipo":"DOBLE","precioPorNoche":120.50}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private HabitacionService habitacionService;

    @Test
    @DisplayName("RECEPCIONISTA no puede crear habitaciones (403)")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void recepcionistaNoCreaHabitacion() throws Exception {
        mockMvc.perform(post("/api/habitaciones")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_HABITACION))
                .andExpect(status().isForbidden());

        verify(habitacionService, never()).crear(any());
    }

    @Test
    @DisplayName("ADMIN crea habitaciones (201)")
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminCreaHabitacion() throws Exception {
        when(habitacionService.crear(any())).thenReturn(respuesta(1L, "101", EstadoHabitacion.DISPONIBLE));

        mockMvc.perform(post("/api/habitaciones")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_HABITACION))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.numero").value("101"));
    }

    @Test
    @DisplayName("RECEPCIONISTA no puede eliminar habitaciones (403)")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void recepcionistaNoEliminaHabitacion() throws Exception {
        mockMvc.perform(delete("/api/habitaciones/1"))
                .andExpect(status().isForbidden());

        verify(habitacionService, never()).eliminar(any());
    }

    @Test
    @DisplayName("RECEPCIONISTA sí puede cambiar el estado operativo de una habitación")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void recepcionistaCambiaEstado() throws Exception {
        when(habitacionService.cambiarEstado(eq(1L), eq(EstadoHabitacion.LIMPIEZA)))
                .thenReturn(respuesta(1L, "101", EstadoHabitacion.LIMPIEZA));

        mockMvc.perform(patch("/api/habitaciones/1/estado")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"estado\":\"LIMPIEZA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("LIMPIEZA"));
    }

    @Test
    @DisplayName("RECEPCIONISTA puede listar habitaciones")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void recepcionistaListaHabitaciones() throws Exception {
        when(habitacionService.listar(null))
                .thenReturn(List.of(respuesta(1L, "101", EstadoHabitacion.DISPONIBLE)));

        mockMvc.perform(get("/api/habitaciones"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].numero").value("101"));
    }

    private HabitacionResponse respuesta(Long id, String numero, EstadoHabitacion estado) {
        return new HabitacionResponse(id, numero, TipoHabitacion.DOBLE,
                new BigDecimal("120.50"), estado, null, null);
    }
}
