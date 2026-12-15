package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.service.HabitacionService;
import com.choquequirao.reservas.dto.habitacion.CambioEstadoHabitacionRequest;
import com.choquequirao.reservas.dto.habitacion.HabitacionRequest;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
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
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/habitaciones")
@RequiredArgsConstructor
public class HabitacionController {

    private final HabitacionService habitacionService;

    @GetMapping
    public List<HabitacionResponse> listar(@RequestParam(required = false) EstadoHabitacion estado) {
        return habitacionService.listar(estado);
    }

    @GetMapping("/disponibles")
    public List<HabitacionResponse> disponibles(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaInicio,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaFin) {
        return habitacionService.disponibles(fechaInicio, fechaFin);
    }

    @GetMapping("/{id}")
    public HabitacionResponse obtener(@PathVariable Long id) {
        return habitacionService.obtener(id);
    }

    /** Solo ADMIN puede crear habitaciones y fijar tarifas. */
    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<HabitacionResponse> crear(@Valid @RequestBody HabitacionRequest request) {
        HabitacionResponse creada = habitacionService.crear(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(creada.id())
                .toUri();
        return ResponseEntity.created(location).body(creada);
    }

    /** Solo ADMIN puede editar datos y tarifas de la habitación. */
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public HabitacionResponse actualizar(@PathVariable Long id, @Valid @RequestBody HabitacionRequest request) {
        return habitacionService.actualizar(id, request);
    }

    /**
     * Cambio de estado operativo. Lo puede hacer recepción
     * (p. ej. LIMPIEZA -> DISPONIBLE al terminar la limpieza).
     */
    @PatchMapping("/{id}/estado")
    public HabitacionResponse cambiarEstado(@PathVariable Long id,
                                            @Valid @RequestBody CambioEstadoHabitacionRequest request) {
        return habitacionService.cambiarEstado(id, request.estado());
    }

    /** Solo ADMIN puede eliminar habitaciones. */
    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        habitacionService.eliminar(id);
    }
}
