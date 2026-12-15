package com.choquequirao.reservas.service;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.validation.ValidadorFechas;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.ConflictoReservaException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.exception.ReglaNegocioException;
import com.choquequirao.reservas.repository.HabitacionRepository;
import com.choquequirao.reservas.repository.HuespedRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.specification.ReservaSpecifications;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import com.choquequirao.reservas.dto.reserva.ActualizarReservaRequest;
import com.choquequirao.reservas.dto.reserva.CalendarioResponse;
import com.choquequirao.reservas.dto.reserva.CrearReservaRequest;
import com.choquequirao.reservas.dto.reserva.ReservaResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReservaService {

    private static final int MAX_NOCHES_RESERVA = 365;
    private static final int MAX_NOCHES_CALENDARIO = 366;
    private static final long SIN_EXCLUIR = -1L;

    private final ReservaRepository reservaRepository;
    private final HabitacionRepository habitacionRepository;
    private final HuespedRepository huespedRepository;

    public List<ReservaResponse> listar(EstadoReserva estado,
                                        Long habitacionId,
                                        LocalDate desde,
                                        LocalDate hasta) {
        var spec = ReservaSpecifications.conFiltros(estado, habitacionId, desde, hasta);
        return reservaRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "fechaInicio"))
                .stream()
                .map(ReservaResponse::from)
                .toList();
    }

    public ReservaResponse obtener(Long id) {
        return ReservaResponse.from(buscarReserva(id));
    }

    public CalendarioResponse calendario(LocalDate desde, LocalDate hasta) {
        ValidadorFechas.validar(desde, hasta, MAX_NOCHES_CALENDARIO);
        List<HabitacionResponse> habitaciones = habitacionRepository.findAllByOrderByNumeroAsc()
                .stream()
                .map(HabitacionResponse::from)
                .toList();
        List<ReservaResponse> reservas = reservaRepository
                .findParaCalendario(desde, hasta, EstadoReserva.CANCELADA)
                .stream()
                .map(ReservaResponse::from)
                .toList();
        return new CalendarioResponse(desde, hasta, habitaciones, reservas);
    }

    /**
     * RN01: bloquea la habitación, valida el cruce y recién entonces persiste.
     * El bloqueo pesimista serializa dos creaciones concurrentes para la misma habitación.
     */
    @Transactional
    public ReservaResponse crear(CrearReservaRequest request) {
        long noches = ValidadorFechas.validar(request.fechaInicio(), request.fechaFin(), MAX_NOCHES_RESERVA);

        Habitacion habitacion = bloquearHabitacion(request.habitacionId());
        validarHabitacionReservable(habitacion);
        Huesped huesped = buscarHuesped(request.huespedId());

        EstadoReserva estadoInicial = request.estadoInicial() == null
                ? EstadoReserva.CONFIRMADA
                : request.estadoInicial();
        if (estadoInicial != EstadoReserva.CONFIRMADA && estadoInicial != EstadoReserva.PENDIENTE_PAGO) {
            throw new ReglaNegocioException(
                    "Una reserva nueva solo puede crearse como CONFIRMADA o PENDIENTE_PAGO");
        }

        verificarCruce(habitacion.getId(), request.fechaInicio(), request.fechaFin(), SIN_EXCLUIR);

        Reserva reserva = new Reserva();
        reserva.setHabitacion(habitacion);
        reserva.setHuesped(huesped);
        reserva.setFechaInicio(request.fechaInicio());
        reserva.setFechaFin(request.fechaFin());
        reserva.setEstado(estadoInicial);
        reserva.setObservaciones(request.observaciones());
        aplicarTarifa(reserva, habitacion, noches);

        return ReservaResponse.from(reservaRepository.save(reserva));
    }

    @Transactional
    public ReservaResponse actualizar(Long id, ActualizarReservaRequest request) {
        Reserva reserva = buscarReservaParaEditar(id);
        long noches = ValidadorFechas.validar(request.fechaInicio(), request.fechaFin(), MAX_NOCHES_RESERVA);

        Habitacion habitacion = bloquearHabitacion(request.habitacionId());
        validarHabitacionReservable(habitacion);
        Huesped huesped = buscarHuesped(request.huespedId());

        verificarCruce(habitacion.getId(), request.fechaInicio(), request.fechaFin(), id);

        reserva.setHabitacion(habitacion);
        reserva.setHuesped(huesped);
        reserva.setFechaInicio(request.fechaInicio());
        reserva.setFechaFin(request.fechaFin());
        reserva.setObservaciones(request.observaciones());
        aplicarTarifa(reserva, habitacion, noches);

        return ReservaResponse.from(reserva);
    }

    @Transactional
    public ReservaResponse confirmar(Long id) {
        Reserva reserva = buscarReservaBloqueada(id);
        if (reserva.getEstado() != EstadoReserva.PENDIENTE_PAGO) {
            throw new ConflictoException("Solo se puede confirmar una reserva en estado PENDIENTE_PAGO");
        }
        reserva.setEstado(EstadoReserva.CONFIRMADA);
        return ReservaResponse.from(reserva);
    }

    /** RF05: check-in -> reserva CHECK_IN y habitación OCUPADA. */
    @Transactional
    public ReservaResponse checkIn(Long id) {
        Reserva reserva = buscarReservaBloqueada(id);
        if (reserva.getEstado() != EstadoReserva.CONFIRMADA) {
            throw new ConflictoException("Solo se puede hacer check-in de una reserva CONFIRMADA");
        }
        if (reserva.getHabitacion().getEstado() == EstadoHabitacion.MANTENIMIENTO) {
            throw new ConflictoException("La habitación está en mantenimiento y no admite check-in");
        }
        reserva.setEstado(EstadoReserva.CHECK_IN);
        reserva.getHabitacion().setEstado(EstadoHabitacion.OCUPADA);
        return ReservaResponse.from(reserva);
    }

    /** RF05 + RN02: check-out -> reserva CHECK_OUT y habitación LIMPIEZA Automáticamente. */
    @Transactional
    public ReservaResponse checkOut(Long id) {
        Reserva reserva = buscarReservaBloqueada(id);
        if (reserva.getEstado() != EstadoReserva.CHECK_IN) {
            throw new ConflictoException("Solo se puede hacer check-out de una reserva en estado CHECK_IN");
        }
        reserva.setEstado(EstadoReserva.CHECK_OUT);
        reserva.getHabitacion().setEstado(EstadoHabitacion.LIMPIEZA);
        return ReservaResponse.from(reserva);
    }

    @Transactional
    public ReservaResponse cancelar(Long id) {
        Reserva reserva = buscarReservaBloqueada(id);
        if (reserva.getEstado() != EstadoReserva.CONFIRMADA
                && reserva.getEstado() != EstadoReserva.PENDIENTE_PAGO) {
            throw new ConflictoException("Solo se pueden cancelar reservas CONFIRMADA o PENDIENTE_PAGO");
        }
        reserva.setEstado(EstadoReserva.CANCELADA);
        return ReservaResponse.from(reserva);
    }

    private void verificarCruce(Long habitacionId, LocalDate inicio, LocalDate fin, Long excluirId) {
        var solapamiento = ReservaSpecifications.solapamiento(habitacionId, inicio, fin, excluirId);
        long cruces = reservaRepository.count(solapamiento);
        if (cruces > 0) {
            List<Habitacion> libres = habitacionRepository.findDisponiblesEnRango(
                    inicio, fin, EstadoReserva.ACTIVOS, EstadoHabitacion.MANTENIMIENTO);
            throw new ConflictoReservaException(
                    "La habitación seleccionada ya tiene una reserva activa en el rango solicitado",
                    libres);
        }
    }

    private Habitacion bloquearHabitacion(Long id) {
        return habitacionRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Habitación no encontrada con id " + id));
    }

    private void validarHabitacionReservable(Habitacion habitacion) {
        if (habitacion.getEstado() == EstadoHabitacion.MANTENIMIENTO) {
            throw new ConflictoException("La habitación " + habitacion.getNumero() + " está en mantenimiento");
        }
    }

    private Huesped buscarHuesped(Long id) {
        return huespedRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Huésped no encontrado con id " + id));
    }

    private Reserva buscarReserva(Long id) {
        return reservaRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Reserva no encontrada con id " + id));
    }

    private Reserva buscarReservaBloqueada(Long id) {
        return reservaRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Reserva no encontrada con id " + id));
    }

    private Reserva buscarReservaParaEditar(Long id) {
        Reserva reserva = buscarReservaBloqueada(id);
        if (reserva.getEstado() == EstadoReserva.CHECK_IN) {
            throw new ConflictoException("No se puede editar una reserva que ya hizo check-in");
        }
        if (reserva.getEstado() == EstadoReserva.CHECK_OUT) {
            throw new ConflictoException("No se puede editar una reserva que ya hizo check-out");
        }
        if (reserva.getEstado() == EstadoReserva.CANCELADA) {
            throw new ConflictoException("No se puede editar una reserva cancelada");
        }
        return reserva;
    }

    private void aplicarTarifa(Reserva reserva, Habitacion habitacion, long noches) {
        BigDecimal precio = habitacion.getPrecioPorNoche();
        reserva.setPrecioPorNoche(precio);
        reserva.setTotal(precio.multiply(BigDecimal.valueOf(noches)).setScale(2, RoundingMode.HALF_UP));
    }
}
