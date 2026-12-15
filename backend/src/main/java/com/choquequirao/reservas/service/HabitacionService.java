package com.choquequirao.reservas.service;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.validation.ValidadorFechas;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.repository.HabitacionRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.dto.habitacion.HabitacionRequest;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HabitacionService {

    private static final int MAX_NOCHES_CONSULTA = 366;

    private final HabitacionRepository habitacionRepository;
    private final ReservaRepository reservaRepository;

    public List<HabitacionResponse> listar(EstadoHabitacion estado) {
        List<Habitacion> habitaciones = estado == null
                ? habitacionRepository.findAllByOrderByNumeroAsc()
                : habitacionRepository.findByEstadoOrderByNumeroAsc(estado);
        return habitaciones.stream().map(HabitacionResponse::from).toList();
    }

    public HabitacionResponse obtener(Long id) {
        return HabitacionResponse.from(buscar(id));
    }

    public List<HabitacionResponse> disponibles(LocalDate fechaInicio, LocalDate fechaFin) {
        ValidadorFechas.validar(fechaInicio, fechaFin, MAX_NOCHES_CONSULTA);
        return habitacionRepository
                .findDisponiblesEnRango(fechaInicio, fechaFin, EstadoReserva.ACTIVOS, EstadoHabitacion.MANTENIMIENTO)
                .stream()
                .map(HabitacionResponse::from)
                .toList();
    }

    @Transactional
    public HabitacionResponse crear(HabitacionRequest request) {
        String numero = normalizarNumero(request.numero());
        if (habitacionRepository.existsByNumeroIgnoreCase(numero)) {
            throw new ConflictoException("Ya existe una habitación con el número " + numero);
        }

        Habitacion habitacion = new Habitacion();
        habitacion.setNumero(numero);
        habitacion.setTipo(request.tipo());
        habitacion.setPrecioPorNoche(request.precioPorNoche());
        habitacion.setEstado(request.estado() == null ? EstadoHabitacion.DISPONIBLE : request.estado());
        return HabitacionResponse.from(habitacionRepository.save(habitacion));
    }

    @Transactional
    public HabitacionResponse actualizar(Long id, HabitacionRequest request) {
        Habitacion habitacion = buscar(id);
        String numero = normalizarNumero(request.numero());

        if (habitacionRepository.existsByNumeroIgnoreCaseAndIdNot(numero, id)) {
            throw new ConflictoException("Ya existe otra habitación con el número " + numero);
        }

        habitacion.setNumero(numero);
        habitacion.setTipo(request.tipo());
        habitacion.setPrecioPorNoche(request.precioPorNoche());
        if (request.estado() != null) {
            habitacion.setEstado(request.estado());
        }
        return HabitacionResponse.from(habitacion);
    }

    @Transactional
    public HabitacionResponse cambiarEstado(Long id, EstadoHabitacion nuevoEstado) {
        Habitacion habitacion = buscar(id);
        if (habitacion.getEstado() == EstadoHabitacion.OCUPADA && nuevoEstado == EstadoHabitacion.MANTENIMIENTO) {
            throw new ConflictoException("No se puede enviar a mantenimiento una habitación ocupada");
        }
        habitacion.setEstado(nuevoEstado);
        return HabitacionResponse.from(habitacion);
    }

    @Transactional
    public void eliminar(Long id) {
        Habitacion habitacion = buscar(id);
        if (reservaRepository.existsByHabitacionId(id)) {
            throw new ConflictoException("No se puede eliminar la habitación porque tiene reservas asociadas");
        }
        habitacionRepository.delete(habitacion);
    }

    private Habitacion buscar(Long id) {
        return habitacionRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Habitación no encontrada con id " + id));
    }

    private String normalizarNumero(String numero) {
        return numero == null ? "" : numero.trim().toUpperCase();
    }
}
