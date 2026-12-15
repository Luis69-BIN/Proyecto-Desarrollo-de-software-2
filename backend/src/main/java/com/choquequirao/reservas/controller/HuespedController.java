package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.service.HuespedService;
import com.choquequirao.reservas.dto.huesped.HuespedRequest;
import com.choquequirao.reservas.dto.huesped.HuespedResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/huespedes")
@RequiredArgsConstructor
public class HuespedController {

    private final HuespedService huespedService;

    @GetMapping
    public List<HuespedResponse> listar(@RequestParam(required = false) String q) {
        return huespedService.listar(q);
    }

    @GetMapping("/{id}")
    public HuespedResponse obtener(@PathVariable Long id) {
        return huespedService.obtener(id);
    }

    @PostMapping
    public ResponseEntity<HuespedResponse> crear(@Valid @RequestBody HuespedRequest request) {
        HuespedResponse creado = huespedService.crear(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(creado.id())
                .toUri();
        return ResponseEntity.created(location).body(creado);
    }

    @PutMapping("/{id}")
    public HuespedResponse actualizar(@PathVariable Long id, @Valid @RequestBody HuespedRequest request) {
        return huespedService.actualizar(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        huespedService.eliminar(id);
    }
}
