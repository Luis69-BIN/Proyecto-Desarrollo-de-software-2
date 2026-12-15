package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.service.ReservaService;
import com.choquequirao.reservas.dto.reserva.CalendarioResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/calendario")
@RequiredArgsConstructor
public class CalendarioController {

    private static final int DIAS_POR_DEFECTO = 14;

    private final ReservaService reservaService;

    @GetMapping
    public CalendarioResponse calendario(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        LocalDate inicio = desde == null ? LocalDate.now() : desde;
        LocalDate fin = hasta == null ? inicio.plusDays(DIAS_POR_DEFECTO) : hasta;
        return reservaService.calendario(inicio, fin);
    }
}
