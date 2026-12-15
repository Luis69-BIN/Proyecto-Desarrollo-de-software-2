package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.service.ReporteService;
import com.choquequirao.reservas.service.reporte.ReporteOcupacionData;
import com.choquequirao.reservas.service.reporte.ReportePdf;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;

/**
 * Reportes de ocupación e ingresos. Exclusivo del rol ADMIN (RF07 / RNF de seguridad).
 */
@RestController
@RequestMapping("/api/reportes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class ReporteController {

    private final ReporteService reporteService;

    @GetMapping("/ocupacion")
    public ReporteOcupacionData ocupacion(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaFin,
            @AuthenticationPrincipal Jwt jwt) {
        return reporteService.calcular(fechaInicio, fechaFin, usuario(jwt));
    }

    @GetMapping(value = "/ocupacion/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> ocupacionPdf(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaFin,
            @AuthenticationPrincipal Jwt jwt) {
        ReportePdf pdf = reporteService.generar(fechaInicio, fechaFin, usuario(jwt));

        ContentDisposition disposicion = ContentDisposition.attachment()
                .filename(pdf.nombreArchivo(), StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, disposicion.toString())
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(pdf.contenido().length)
                .body(pdf.contenido());
    }

    private String usuario(Jwt jwt) {
        if (jwt == null) {
            return "desconocido";
        }
        String username = jwt.getClaimAsString("preferred_username");
        return username != null ? username : jwt.getSubject();
    }
}
