package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.service.ReservaService;
import com.choquequirao.reservas.dto.reserva.ActualizarReservaRequest;
import com.choquequirao.reservas.dto.reserva.CrearReservaRequest;
import com.choquequirao.reservas.dto.reserva.ReservaResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reservas")
@RequiredArgsConstructor
public class ReservaController {

    private final ReservaService reservaService;

    @GetMapping
    public List<ReservaResponse> listar(
            @RequestParam(required = false) EstadoReserva estado,
            @RequestParam(required = false) Long habitacionId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate desde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate hasta) {
        return reservaService.listar(estado, habitacionId, desde, hasta);
    }

    @GetMapping("/{id}")
    public ReservaResponse obtener(@PathVariable Long id) {
        return reservaService.obtener(id);
    }

    /** RF04 + RN01: crea la reserva validando el cruce de fechas. */
    @PostMapping
    public ResponseEntity<ReservaResponse> crear(@Valid @RequestBody CrearReservaRequest request) {
        ReservaResponse creada = reservaService.crear(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(creada.id())
                .toUri();
        return ResponseEntity.created(location).body(creada);
    }

    @PutMapping("/{id}")
    public ReservaResponse actualizar(@PathVariable Long id,
                                      @Valid @RequestBody ActualizarReservaRequest request) {
        return reservaService.actualizar(id, request);
    }

    @PatchMapping("/{id}/confirmar")
    public ReservaResponse confirmar(@PathVariable Long id) {
        return reservaService.confirmar(id);
    }

    @PatchMapping("/{id}/check-in")
    public ReservaResponse checkIn(@PathVariable Long id) {
        return reservaService.checkIn(id);
    }

    @PatchMapping("/{id}/check-out")
    public ReservaResponse checkOut(@PathVariable Long id) {
        return reservaService.checkOut(id);
    }

    @PatchMapping("/{id}/cancelar")
    public ReservaResponse cancelar(@PathVariable Long id) {
        return reservaService.cancelar(id);
    }
}
