package com.choquequirao.reservas.service;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.ConflictoReservaException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.exception.ReglaNegocioException;
import com.choquequirao.reservas.repository.HabitacionRepository;
import com.choquequirao.reservas.repository.HuespedRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.dto.reserva.ActualizarReservaRequest;
import com.choquequirao.reservas.dto.reserva.CalendarioResponse;
import com.choquequirao.reservas.dto.reserva.CrearReservaRequest;
import com.choquequirao.reservas.dto.reserva.ReservaResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReservaServiceTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 3, 10);
    private static final LocalDate FIN = LocalDate.of(2026, 3, 13);

    @Mock
    private ReservaRepository reservaRepository;

    @Mock
    private HabitacionRepository habitacionRepository;

    @Mock
    private HuespedRepository huespedRepository;

    @InjectMocks
    private ReservaService reservaService;

    private Habitacion habitacion;
    private Huesped huesped;

    @BeforeEach
    void setUp() {
        habitacion = new Habitacion();
        habitacion.setId(1L);
        habitacion.setNumero("101");
        habitacion.setTipo(TipoHabitacion.DOBLE);
        habitacion.setPrecioPorNoche(new BigDecimal("120.50"));
        habitacion.setEstado(EstadoHabitacion.DISPONIBLE);

        huesped = new Huesped();
        huesped.setId(2L);
        huesped.setNombreCompleto("Ana Pérez");
        huesped.setDni("12345678");
        huesped.setTelefono("987654321");
        huesped.setLugarProcedencia("Cusco");
    }

    @Test
    @DisplayName("RN01: crear reserva sin cruce calcula noches, total y estado CONFIRMADA")
    void crearReservaCalculaTotal() {
        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(habitacion));
        when(huespedRepository.findById(2L)).thenReturn(Optional.of(huesped));
        when(reservaRepository.count(any(Specification.class))).thenReturn(0L);
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(inv -> inv.getArgument(0));

        ReservaResponse response = reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, null, "Llegada nocturna"));

        assertThat(response.noches()).isEqualTo(3);
        assertThat(response.estado()).isEqualTo(EstadoReserva.CONFIRMADA);
        assertThat(response.precioPorNoche()).isEqualByComparingTo("120.50");
        assertThat(response.total()).isEqualByComparingTo("361.50");
        verify(reservaRepository).save(any(Reserva.class));
    }

    @Test
    @DisplayName("RN01: un cruce devuelve 409 con habitaciones libres y no persiste")
    void crearReservaConCruceSugiereHabitacionesLibres() {
        Habitacion libre = new Habitacion();
        libre.setId(9L);
        libre.setNumero("202");
        libre.setTipo(TipoHabitacion.MATRIMONIAL);
        libre.setPrecioPorNoche(new BigDecimal("150.00"));
        libre.setEstado(EstadoHabitacion.DISPONIBLE);

        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(habitacion));
        when(huespedRepository.findById(2L)).thenReturn(Optional.of(huesped));
        when(reservaRepository.count(any(Specification.class))).thenReturn(1L);
        when(habitacionRepository.findDisponiblesEnRango(eq(INICIO), eq(FIN), anyCollection(),
                eq(EstadoHabitacion.MANTENIMIENTO))).thenReturn(List.of(libre));

        assertThatThrownBy(() -> reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, null, null)))
                .isInstanceOf(ConflictoReservaException.class)
                .hasMessageContaining("reserva activa")
                .satisfies(ex -> assertThat(((ConflictoReservaException) ex).getHabitacionesLibres())
                        .extracting(Habitacion::getNumero)
                        .containsExactly("202"));

        verify(reservaRepository, never()).save(any(Reserva.class));
    }

    @Test
    @DisplayName("No se puede reservar una habitación en mantenimiento")
    void crearReservaEnMantenimientoFalla() {
        habitacion.setEstado(EstadoHabitacion.MANTENIMIENTO);
        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(habitacion));

        assertThatThrownBy(() -> reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, null, null)))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("mantenimiento");
    }

    @Test
    @DisplayName("RN02: check-in deja la reserva CHECK_IN y la habitación OCUPADA")
    void checkInOcupaHabitacion() {
        Reserva reserva = reservaConfirmada();
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        ReservaResponse response = reservaService.checkIn(10L);

        assertThat(response.estado()).isEqualTo(EstadoReserva.CHECK_IN);
        assertThat(habitacion.getEstado()).isEqualTo(EstadoHabitacion.OCUPADA);
    }

    @Test
    @DisplayName("RN02: check-out deja la reserva CHECK_OUT y la habitación LIMPIEZA")
    void checkOutDejaHabitacionEnLimpieza() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.CHECK_IN);
        habitacion.setEstado(EstadoHabitacion.OCUPADA);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        ReservaResponse response = reservaService.checkOut(10L);

        assertThat(response.estado()).isEqualTo(EstadoReserva.CHECK_OUT);
        assertThat(habitacion.getEstado()).isEqualTo(EstadoHabitacion.LIMPIEZA);
    }

    @Test
    @DisplayName("No se puede hacer check-in de una reserva PENDIENTE_PAGO")
    void checkInRequiereConfirmada() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.PENDIENTE_PAGO);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.checkIn(10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("CONFIRMADA");
    }

    @Test
    @DisplayName("Solo se confirma una reserva PENDIENTE_PAGO")
    void confirmarSoloDesdePendientePago() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.PENDIENTE_PAGO);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThat(reservaService.confirmar(10L).estado()).isEqualTo(EstadoReserva.CONFIRMADA);
    }

    @Test
    @DisplayName("No se puede confirmar una reserva ya confirmada")
    void confirmarReservaYaConfirmadaFalla() {
        Reserva reserva = reservaConfirmada();
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.confirmar(10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("PENDIENTE_PAGO");
    }

    @Test
    @DisplayName("Cancelar una reserva activa la deja CANCELADA")
    void cancelarReservaActiva() {
        Reserva reserva = reservaConfirmada();
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThat(reservaService.cancelar(10L).estado()).isEqualTo(EstadoReserva.CANCELADA);
    }

    @Test
    @DisplayName("No se puede hacer check-in de una reserva con la habitación en mantenimiento")
    void checkInConHabitacionEnMantenimientoFalla() {
        Reserva reserva = reservaConfirmada();
        habitacion.setEstado(EstadoHabitacion.MANTENIMIENTO);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.checkIn(10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("mantenimiento");
    }

    @Test
    @DisplayName("No se puede hacer check-out de una reserva que no está en CHECK_IN")
    void checkOutRequiereCheckIn() {
        Reserva reserva = reservaConfirmada();
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.checkOut(10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("CHECK_IN");
    }

    @Test
    @DisplayName("Obtener una reserva inexistente lanza 404")
    void obtenerInexistente() {
        when(reservaRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reservaService.obtener(99L))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessageContaining("99");
    }

    @Test
    @DisplayName("Listar aplica el filtro y ordena por fecha de inicio descendente")
    void listarAplicaFiltro() {
        when(reservaRepository.findAll(any(Specification.class), any(Sort.class)))
                .thenReturn(List.of(reservaConfirmada()));

        List<ReservaResponse> respuesta = reservaService.listar(
                EstadoReserva.CONFIRMADA, 1L, INICIO, FIN);

        assertThat(respuesta).hasSize(1);
        verify(reservaRepository).findAll(any(Specification.class), any(Sort.class));
    }

    @Test
    @DisplayName("Calendario devuelve habitaciones y reservas del rango")
    void calendarioDevuelveDatos() {
        when(habitacionRepository.findAllByOrderByNumeroAsc()).thenReturn(List.of(habitacion));
        when(reservaRepository.findParaCalendario(eq(INICIO), eq(FIN), eq(EstadoReserva.CANCELADA)))
                .thenReturn(List.of(reservaConfirmada()));

        CalendarioResponse respuesta = reservaService.calendario(INICIO, FIN);

        assertThat(respuesta.desde()).isEqualTo(INICIO);
        assertThat(respuesta.habitaciones()).hasSize(1);
        assertThat(respuesta.reservas()).hasSize(1);
    }

    @Test
    @DisplayName("Calendario valida el rango de fechas")
    void calendarioValidaRango() {
        assertThatThrownBy(() -> reservaService.calendario(FIN, INICIO))
                .isInstanceOf(ReglaNegocioException.class);
    }

    @Test
    @DisplayName("Crear con estado inicial no permitido lanza regla de negocio")
    void crearConEstadoInicialInvalido() {
        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(habitacion));
        when(huespedRepository.findById(2L)).thenReturn(Optional.of(huesped));

        assertThatThrownBy(() -> reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, EstadoReserva.CHECK_IN, null)))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("CONFIRMADA");
    }

    @Test
    @DisplayName("Crear con PENDIENTE_PAGO respeta el estado inicial")
    void crearPendientePago() {
        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(habitacion));
        when(huespedRepository.findById(2L)).thenReturn(Optional.of(huesped));
        when(reservaRepository.count(any(Specification.class))).thenReturn(0L);
        when(reservaRepository.save(any(Reserva.class))).thenAnswer(inv -> inv.getArgument(0));

        ReservaResponse respuesta = reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, EstadoReserva.PENDIENTE_PAGO, null));

        assertThat(respuesta.estado()).isEqualTo(EstadoReserva.PENDIENTE_PAGO);
    }

    @Test
    @DisplayName("Crear con habitación inexistente lanza 404")
    void crearHabitacionInexistente() {
        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, null, null)))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    @DisplayName("Crear con huésped inexistente lanza 404")
    void crearHuespedInexistente() {
        when(habitacionRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(habitacion));
        when(huespedRepository.findById(2L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> reservaService.crear(new CrearReservaRequest(
                1L, 2L, INICIO, FIN, null, null)))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    @DisplayName("Actualizar una reserva recorta noches y recalcula el total")
    void actualizarReserva() {
        Reserva reserva = reservaConfirmada();
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));
        when(habitacionRepository.findByIdForUpdate(3L)).thenReturn(Optional.of(habitacion));
        when(huespedRepository.findById(2L)).thenReturn(Optional.of(huesped));
        when(reservaRepository.count(any(Specification.class))).thenReturn(0L);

        ReservaResponse respuesta = reservaService.actualizar(10L,
                new ActualizarReservaRequest(3L, 2L, INICIO, INICIO.plusDays(2), "Sin cambios"));

        assertThat(respuesta.noches()).isEqualTo(2);
        assertThat(respuesta.total()).isEqualByComparingTo("241.00");
        assertThat(respuesta.observaciones()).isEqualTo("Sin cambios");
    }

    @Test
    @DisplayName("No se puede editar una reserva con check-in")
    void actualizarConCheckInFalla() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.CHECK_IN);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.actualizar(10L,
                new ActualizarReservaRequest(1L, 2L, INICIO, FIN, null)))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("check-in");
    }

    @Test
    @DisplayName("No se puede editar una reserva con check-out")
    void actualizarConCheckOutFalla() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.CHECK_OUT);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.actualizar(10L,
                new ActualizarReservaRequest(1L, 2L, INICIO, FIN, null)))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("check-out");
    }

    @Test
    @DisplayName("No se puede editar una reserva cancelada")
    void actualizarCanceladaFalla() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.CANCELADA);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.actualizar(10L,
                new ActualizarReservaRequest(1L, 2L, INICIO, FIN, null)))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("cancelada");
    }

    @Test
    @DisplayName("No se puede cancelar una reserva ya finalizada")
    void cancelarSoloEstadosVivos() {
        Reserva reserva = reservaConfirmada();
        reserva.setEstado(EstadoReserva.CHECK_OUT);
        when(reservaRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(reserva));

        assertThatThrownBy(() -> reservaService.cancelar(10L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("cancelar");
    }

    private Reserva reservaConfirmada() {
        Reserva reserva = new Reserva();
        reserva.setId(10L);
        reserva.setHabitacion(habitacion);
        reserva.setHuesped(huesped);
        reserva.setFechaInicio(INICIO);
        reserva.setFechaFin(FIN);
        reserva.setEstado(EstadoReserva.CONFIRMADA);
        reserva.setPrecioPorNoche(new BigDecimal("120.50"));
        reserva.setTotal(new BigDecimal("361.50"));
        return reserva;
    }
}
