package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.SecurityConfig;
import com.choquequirao.reservas.service.ReporteService;
import com.choquequirao.reservas.service.reporte.ReporteOcupacionData;
import com.choquequirao.reservas.service.reporte.ReportePdf;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ReporteController.class)
@Import({SecurityConfig.class, TestSecurityProperties.class})
class ReporteControllerSecurityTest {

    private static final String URL_JSON = "/api/reportes/ocupacion";
    private static final String URL_PDF = "/api/reportes/ocupacion/pdf";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ReporteService reporteService;

    @Test
    @DisplayName("ADMIN descarga el PDF con cabecera de adjunto")
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminDescargaPdf() throws Exception {
        byte[] contenido = "%PDF-1.4 contenido de prueba".getBytes(StandardCharsets.US_ASCII);
        when(reporteService.generar(any(), any(), any()))
                .thenReturn(new ReportePdf(contenido, "reporte-ocupacion-20260101-20260111.pdf"));

        mockMvc.perform(get(URL_PDF)
                        .param("fechaInicio", "2026-01-01")
                        .param("fechaFin", "2026-01-11"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("attachment")))
                .andExpect(content().bytes(contenido));
    }

    @Test
    @DisplayName("RECEPCIONISTA no puede descargar el reporte PDF (403)")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void recepcionistaNoDescargaPdf() throws Exception {
        mockMvc.perform(get(URL_PDF)
                        .param("fechaInicio", "2026-01-01")
                        .param("fechaFin", "2026-01-11"))
                .andExpect(status().isForbidden());

        verify(reporteService, never()).generar(any(), any(), any());
    }

    @Test
    @DisplayName("RECEPCIONISTA no puede ver el reporte JSON (403)")
    @WithMockUser(username = "recepcionista", roles = "RECEPCIONISTA")
    void recepcionistaNoVeReporteJson() throws Exception {
        mockMvc.perform(get(URL_JSON)
                        .param("fechaInicio", "2026-01-01")
                        .param("fechaFin", "2026-01-11"))
                .andExpect(status().isForbidden());

        verify(reporteService, never()).calcular(any(), any(), any());
    }

    @Test
    @DisplayName("ADMIN obtiene el reporte JSON")
    @WithMockUser(username = "admin", roles = "ADMIN")
    void adminVeReporteJson() throws Exception {
        ReporteOcupacionData data = new ReporteOcupacionData(
                LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 11),
                3, 30, 12, new BigDecimal("40.00"), new BigDecimal("600.00"),
                List.of(), LocalDateTime.now(), "admin");
        when(reporteService.calcular(any(), any(), any())).thenReturn(data);

        mockMvc.perform(get(URL_JSON)
                        .param("fechaInicio", "2026-01-01")
                        .param("fechaFin", "2026-01-11"))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.nochesOcupadas").value(12))
                .andExpect(jsonPath("$.totalHabitaciones").value(3));
    }

    @Test
    @DisplayName("Sin token el reporte responde 401")
    void sinTokenResponde401() throws Exception {
        mockMvc.perform(get(URL_JSON)
                        .param("fechaInicio", "2026-01-01")
                        .param("fechaFin", "2026-01-11"))
                .andExpect(status().isUnauthorized());
    }
}
