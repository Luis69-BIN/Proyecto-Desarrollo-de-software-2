package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.SecurityConfig;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.service.ReservaService;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import com.choquequirao.reservas.dto.reserva.CalendarioResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = CalendarioController.class)
@Import({SecurityConfig.class, TestSecurityProperties.class})
class CalendarioControllerSecurityTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 7, 1);
    private static final LocalDate FIN = LocalDate.of(2026, 7, 15);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReservaService reservaService;

    @Test
    @DisplayName("Calendario con rango explícito devuelve 200")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void calendarioConRango() throws Exception {
        when(reservaService.calendario(eq(INICIO), eq(FIN)))
                .thenReturn(new CalendarioResponse(INICIO, FIN,
                        List.of(new HabitacionResponse(1L, "101", TipoHabitacion.DOBLE,
                                new BigDecimal("120.50"), null, null, null)),
                        List.of()));

        mockMvc.perform(get("/api/calendario")
                        .param("desde", "2026-07-01")
                        .param("hasta", "2026-07-15"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desde").value("2026-07-01"))
                .andExpect(jsonPath("$.habitaciones[0].numero").value("101"));
    }

    @Test
    @DisplayName("Calendario sin parámetros usa hoy y el rango por defecto")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void calendarioSinParametros() throws Exception {
        LocalDate hoy = LocalDate.now();
        when(reservaService.calendario(eq(hoy), eq(hoy.plusDays(14))))
                .thenReturn(new CalendarioResponse(hoy, hoy.plusDays(14), List.of(), List.of()));

        mockMvc.perform(get("/api/calendario"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.desde").value(hoy.toString()));
    }

    @Test
    @DisplayName("Calendario sin autenticación devuelve 401")
    void sinAutenticacionDevuelve401() throws Exception {
        mockMvc.perform(get("/api/calendario"))
                .andExpect(status().isUnauthorized());
    }
}
