package com.choquequirao.reservas.repository;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.specification.ReservaSpecifications;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class ReservaRepositoryTest {

    private static final LocalDate DIA = LocalDate.of(2026, 6, 1);

    @Autowired
    private ReservaRepository reservaRepository;

    @Autowired
    private HabitacionRepository habitacionRepository;

    @Autowired
    private HuespedRepository huespedRepository;

    private Habitacion habitacion;
    private Huesped huesped;

    @BeforeEach
    void setUp() {
        habitacion = crearHabitacion("101", EstadoHabitacion.DISPONIBLE);
        huesped = crearHuesped("87654321");
    }

    @Test
    @DisplayName("RN01: detecta solapamiento cuando la nueva reserva empieza dentro de la existente")
    void detectaSolapamientoParcial() {
        crearReserva(habitacion, DIA, DIA.plusDays(4), EstadoReserva.CONFIRMADA);

        long cruces = reservaRepository.count(ReservaSpecifications.solapamiento(habitacion.getId(), DIA.plusDays(2), DIA.plusDays(6), -1L));

        assertThat(cruces).isEqualTo(1);
    }

    @Test
    @DisplayName("RN01: detecta solapamiento cuando la nueva reserva contiene a la existente")
    void detectaSolapamientoContenedor() {
        crearReserva(habitacion, DIA.plusDays(2), DIA.plusDays(4), EstadoReserva.CONFIRMADA);

        long cruces = reservaRepository.count(ReservaSpecifications.solapamiento(habitacion.getId(), DIA, DIA.plusDays(8), -1L));

        assertThat(cruces).isEqualTo(1);
    }

    @Test
    @DisplayName("RN01: fechas adyacentes no se consideran cruce ([inicio, fin))")
    void fechasAdyacentesNoSolapan() {
        crearReserva(habitacion, DIA, DIA.plusDays(3), EstadoReserva.CONFIRMADA);

        long despues = reservaRepository.count(ReservaSpecifications.solapamiento(habitacion.getId(), DIA.plusDays(3), DIA.plusDays(5), -1L));
        long antes = reservaRepository.count(ReservaSpecifications.solapamiento(habitacion.getId(), DIA.minusDays(2), DIA, -1L));

        assertThat(despues).isZero();
        assertThat(antes).isZero();
    }

    @Test
    @DisplayName("RN01: las reservas canceladas no bloquean la disponibilidad")
    void reservaCanceladaNoBloquea() {
        crearReserva(habitacion, DIA, DIA.plusDays(4), EstadoReserva.CANCELADA);

        long cruces = reservaRepository.count(ReservaSpecifications.solapamiento(habitacion.getId(), DIA.plusDays(1), DIA.plusDays(2), -1L));

        assertThat(cruces).isZero();
    }

    @Test
    @DisplayName("RN01: al editar no se cuenta la propia reserva")
    void exclusionDeLaPropiaReserva() {
        Reserva propia = crearReserva(habitacion, DIA, DIA.plusDays(4), EstadoReserva.CONFIRMADA);

        long cruces = reservaRepository.count(
                ReservaSpecifications.solapamiento(habitacion.getId(), DIA, DIA.plusDays(4), propia.getId()));

        assertThat(cruces).isZero();
    }

    @Test
    @DisplayName("Otra habitación libre no se ve afectada por el cruce de la primera")
    void habitacionDistintaNoSeBloquea() {
        Habitacion otra = crearHabitacion("102", EstadoHabitacion.DISPONIBLE);
        crearReserva(habitacion, DIA, DIA.plusDays(4), EstadoReserva.CONFIRMADA);

        long cruces = reservaRepository.count(ReservaSpecifications.solapamiento(otra.getId(), DIA, DIA.plusDays(4), -1L));

        assertThat(cruces).isZero();
    }

    @Test
    @DisplayName("Sugerencia 409: solo devuelve habitaciones libres y omite mantenimiento")
    void sugiereHabitacionesLibres() {
        Habitacion libre = crearHabitacion("102", EstadoHabitacion.DISPONIBLE);
        crearHabitacion("103", EstadoHabitacion.MANTENIMIENTO);
        crearReserva(habitacion, DIA, DIA.plusDays(4), EstadoReserva.CONFIRMADA);

        List<Habitacion> disponibles = habitacionRepository.findDisponiblesEnRango(
                DIA.plusDays(1), DIA.plusDays(2),
                EstadoReserva.ACTIVOS, EstadoHabitacion.MANTENIMIENTO);

        assertThat(disponibles).extracting(Habitacion::getNumero).containsExactly(libre.getNumero());
    }

    @Test
    @DisplayName("Filtro por estado devuelve solo las reservas de ese estado")
    void filtroPorEstado() {
        crearReserva(habitacion, DIA, DIA.plusDays(2), EstadoReserva.CONFIRMADA);
        crearReserva(habitacion, DIA.plusDays(5), DIA.plusDays(7), EstadoReserva.CANCELADA);

        List<Reserva> resultado = reservaRepository.findAll(
                ReservaSpecifications.conFiltros(EstadoReserva.CONFIRMADA, null, null, null));

        assertThat(resultado).extracting(Reserva::getEstado).containsOnly(EstadoReserva.CONFIRMADA);
    }

    @Test
    @DisplayName("Filtro por habitación devuelve solo las reservas de esa habitación")
    void filtroPorHabitacion() {
        Habitacion otra = crearHabitacion("102", EstadoHabitacion.DISPONIBLE);
        crearReserva(habitacion, DIA, DIA.plusDays(2), EstadoReserva.CONFIRMADA);
        crearReserva(otra, DIA, DIA.plusDays(2), EstadoReserva.CONFIRMADA);

        List<Reserva> resultado = reservaRepository.findAll(
                ReservaSpecifications.conFiltros(null, otra.getId(), null, null));

        assertThat(resultado).isNotEmpty()
                .allSatisfy(r -> assertThat(r.getHabitacion().getId()).isEqualTo(otra.getId()));
    }

    @Test
    @DisplayName("Filtro por rango devuelve las reservas que se cruzan")
    void filtroPorRango() {
        crearReserva(habitacion, DIA, DIA.plusDays(2), EstadoReserva.CONFIRMADA);
        crearReserva(habitacion, DIA.plusDays(20), DIA.plusDays(22), EstadoReserva.CONFIRMADA);

        List<Reserva> resultado = reservaRepository.findAll(
                ReservaSpecifications.conFiltros(null, null, DIA.plusDays(1), DIA.plusDays(10)));

        assertThat(resultado).hasSize(1);
    }

    @Test
    @DisplayName("Sin filtros devuelve todas las reservas")
    void sinFiltros() {
        crearReserva(habitacion, DIA, DIA.plusDays(2), EstadoReserva.CONFIRMADA);

        List<Reserva> resultado = reservaRepository.findAll(
                ReservaSpecifications.conFiltros(null, null, null, null));

        assertThat(resultado).hasSize(1);
    }

    private Habitacion crearHabitacion(String numero, EstadoHabitacion estado) {
        Habitacion h = new Habitacion();
        h.setNumero(numero);
        h.setTipo(TipoHabitacion.DOBLE);
        h.setPrecioPorNoche(new BigDecimal("100.00"));
        h.setEstado(estado);
        return habitacionRepository.save(h);
    }

    private Huesped crearHuesped(String dni) {
        Huesped g = new Huesped();
        g.setNombreCompleto("Ana Pérez");
        g.setDni(dni);
        g.setTelefono("987654321");
        g.setLugarProcedencia("Cusco");
        return huespedRepository.save(g);
    }

    private Reserva crearReserva(Habitacion h, LocalDate inicio, LocalDate fin, EstadoReserva estado) {
        Reserva r = new Reserva();
        r.setHabitacion(h);
        r.setHuesped(huesped);
        r.setFechaInicio(inicio);
        r.setFechaFin(fin);
        r.setEstado(estado);
        r.setPrecioPorNoche(new BigDecimal("100.00"));
        r.setTotal(new BigDecimal("200.00"));
        return reservaRepository.save(r);
    }
}
