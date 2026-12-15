package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.SecurityConfig;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.service.ReservaService;
import com.choquequirao.reservas.dto.habitacion.HabitacionResumenResponse;
import com.choquequirao.reservas.dto.huesped.HuespedResumenResponse;
import com.choquequirao.reservas.dto.reserva.ReservaResponse;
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
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ReservaController.class)
@Import({SecurityConfig.class, TestSecurityProperties.class})
class ReservaControllerSecurityTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 6, 1);
    private static final LocalDate FIN = LocalDate.of(2026, 6, 4);

    private static final String JSON_CREAR = """
            {"habitacionId":1,"huespedId":2,"fechaInicio":"2026-06-01","fechaFin":"2026-06-04"}
            """;

    private static final String JSON_ACTUALIZAR = """
            {"habitacionId":1,"huespedId":2,"fechaInicio":"2026-06-01","fechaFin":"2026-06-04"}
            """;

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReservaService reservaService;

    @Test
    @DisplayName("Listar reservas devuelve 200 con el arreglo")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void listarReservas() throws Exception {
        when(reservaService.listar(isNull(), isNull(), isNull(), isNull()))
                .thenReturn(List.of(reserva(10L)));

        mockMvc.perform(get("/api/reservas"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(10));
    }

    @Test
    @DisplayName("Listar con filtros los pasa al servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void listarConFiltros() throws Exception {
        when(reservaService.listar(eq(EstadoReserva.CONFIRMADA), eq(1L), eq(INICIO), eq(FIN)))
                .thenReturn(List.of(reserva(10L)));

        mockMvc.perform(get("/api/reservas")
                        .param("estado", "CONFIRMADA")
                        .param("habitacionId", "1")
                        .param("desde", "2026-06-01")
                        .param("hasta", "2026-06-04"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Obtener una reserva devuelve 200")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void obtenerReserva() throws Exception {
        when(reservaService.obtener(10L)).thenReturn(reserva(10L));

        mockMvc.perform(get("/api/reservas/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10));
    }

    @Test
    @DisplayName("Crear una reserva devuelve 201 con Location")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void crearReserva() throws Exception {
        when(reservaService.crear(any())).thenReturn(reserva(10L));

        mockMvc.perform(post("/api/reservas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_CREAR))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10));
    }

    @Test
    @DisplayName("Crear con cuerpo inválido devuelve 400 y no llama al servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void crearReservaInvalida() throws Exception {
        mockMvc.perform(post("/api/reservas")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        verify(reservaService, never()).crear(any());
    }

    @Test
    @DisplayName("Actualizar una reserva devuelve 200")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void actualizarReserva() throws Exception {
        when(reservaService.actualizar(eq(10L), any())).thenReturn(reserva(10L));

        mockMvc.perform(put("/api/reservas/10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(JSON_ACTUALIZAR))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10));
    }

    @Test
    @DisplayName("Confirmar una reserva delega en el servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void confirmarReserva() throws Exception {
        when(reservaService.confirmar(10L)).thenReturn(reserva(10L));

        mockMvc.perform(patch("/api/reservas/10/confirmar"))
                .andExpect(status().isOk());

        verify(reservaService).confirmar(10L);
    }

    @Test
    @DisplayName("Check-in y check-out delegan en el servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void checkInYCheckOut() throws Exception {
        when(reservaService.checkIn(10L)).thenReturn(reserva(10L));
        when(reservaService.checkOut(10L)).thenReturn(reserva(10L));

        mockMvc.perform(patch("/api/reservas/10/check-in")).andExpect(status().isOk());
        mockMvc.perform(patch("/api/reservas/10/check-out")).andExpect(status().isOk());

        verify(reservaService).checkIn(10L);
        verify(reservaService).checkOut(10L);
    }

    @Test
    @DisplayName("Cancelar una reserva delega en el servicio")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void cancelarReserva() throws Exception {
        when(reservaService.cancelar(10L)).thenReturn(reserva(10L));

        mockMvc.perform(patch("/api/reservas/10/cancelar"))
                .andExpect(status().isOk());

        verify(reservaService).cancelar(10L);
    }

    @Test
    @DisplayName("Sin autenticación las reservas devuelven 401")
    void sinAutenticacionDevuelve401() throws Exception {
        mockMvc.perform(get("/api/reservas"))
                .andExpect(status().isUnauthorized());
    }

    private ReservaResponse reserva(Long id) {
        HabitacionResumenResponse habitacion = new HabitacionResumenResponse(
                1L, "101", TipoHabitacion.DOBLE, new BigDecimal("120.50"));
        HuespedResumenResponse huesped = new HuespedResumenResponse(2L, "Ana Pérez", "12345678");
        return new ReservaResponse(id, habitacion, huesped, INICIO, FIN, 3,
                EstadoReserva.CONFIRMADA, new BigDecimal("120.50"), new BigDecimal("361.50"),
                null, null, null);
    }
}
