package com.choquequirao.reservas.dto;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.dto.habitacion.HabitacionResumenResponse;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import com.choquequirao.reservas.dto.huesped.HuespedResumenResponse;
import com.choquequirao.reservas.dto.huesped.HuespedResponse;
import com.choquequirao.reservas.dto.reserva.ReservaResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

class DtoMappingTest {

    private Habitacion habitacion;
    private Huesped huesped;
    private Reserva reserva;

    @BeforeEach
    void setUp() {
        habitacion = new Habitacion();
        habitacion.setId(1L);
        habitacion.setNumero("101");
        habitacion.setTipo(TipoHabitacion.DOBLE);
        habitacion.setPrecioPorNoche(new BigDecimal("120.50"));
        habitacion.setEstado(EstadoHabitacion.DISPONIBLE);
        habitacion.setCreadoEn(LocalDateTime.of(2026, 1, 1, 10, 0));
        habitacion.setActualizadoEn(LocalDateTime.of(2026, 1, 2, 11, 0));

        huesped = new Huesped();
        huesped.setId(2L);
        huesped.setNombreCompleto("Ana Pérez");
        huesped.setDni("12345678");
        huesped.setTelefono("987654321");
        huesped.setLugarProcedencia("Cusco");
        huesped.setCreadoEn(LocalDateTime.of(2026, 2, 1, 9, 0));
        huesped.setActualizadoEn(LocalDateTime.of(2026, 2, 2, 9, 30));

        reserva = new Reserva();
        reserva.setId(10L);
        reserva.setHabitacion(habitacion);
        reserva.setHuesped(huesped);
        reserva.setFechaInicio(LocalDate.of(2026, 3, 10));
        reserva.setFechaFin(LocalDate.of(2026, 3, 13));
        reserva.setEstado(EstadoReserva.CONFIRMADA);
        reserva.setPrecioPorNoche(new BigDecimal("120.50"));
        reserva.setTotal(new BigDecimal("361.50"));
        reserva.setObservaciones("Llegada nocturna");
    }

    @Test
    @DisplayName("HabitacionResponse mapea todos los campos")
    void mapeaHabitacion() {
        HabitacionResponse response = HabitacionResponse.from(habitacion);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.numero()).isEqualTo("101");
        assertThat(response.tipo()).isEqualTo(TipoHabitacion.DOBLE);
        assertThat(response.precioPorNoche()).isEqualByComparingTo("120.50");
        assertThat(response.estado()).isEqualTo(EstadoHabitacion.DISPONIBLE);
        assertThat(response.creadoEn()).isNotNull();
        assertThat(response.actualizadoEn()).isNotNull();
    }

    @Test
    @DisplayName("HabitacionResumenResponse mapea el resumen")
    void mapeaHabitacionResumen() {
        HabitacionResumenResponse response = HabitacionResumenResponse.from(habitacion);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.numero()).isEqualTo("101");
        assertThat(response.tipo()).isEqualTo(TipoHabitacion.DOBLE);
        assertThat(response.precioPorNoche()).isEqualByComparingTo("120.50");
    }

    @Test
    @DisplayName("HuespedResponse mapea todos los campos")
    void mapeaHuesped() {
        HuespedResponse response = HuespedResponse.from(huesped);

        assertThat(response.id()).isEqualTo(2L);
        assertThat(response.nombreCompleto()).isEqualTo("Ana Pérez");
        assertThat(response.dni()).isEqualTo("12345678");
        assertThat(response.telefono()).isEqualTo("987654321");
        assertThat(response.lugarProcedencia()).isEqualTo("Cusco");
        assertThat(response.creadoEn()).isNotNull();
        assertThat(response.actualizadoEn()).isNotNull();
    }

    @Test
    @DisplayName("HuespedResumenResponse mapea el resumen")
    void mapeaHuespedResumen() {
        HuespedResumenResponse response = HuespedResumenResponse.from(huesped);

        assertThat(response.id()).isEqualTo(2L);
        assertThat(response.nombreCompleto()).isEqualTo("Ana Pérez");
        assertThat(response.dni()).isEqualTo("12345678");
    }

    @Test
    @DisplayName("ReservaResponse calcula noches y conserva las observaciones")
    void mapeaReserva() {
        ReservaResponse response = ReservaResponse.from(reserva);

        assertThat(response.id()).isEqualTo(10L);
        assertThat(response.noches()).isEqualTo(3);
        assertThat(response.estado()).isEqualTo(EstadoReserva.CONFIRMADA);
        assertThat(response.habitacion().numero()).isEqualTo("101");
        assertThat(response.huesped().dni()).isEqualTo("12345678");
        assertThat(response.total()).isEqualByComparingTo("361.50");
        assertThat(response.observaciones()).isEqualTo("Llegada nocturna");
    }

    @Test
    @DisplayName("EstadoReserva clasifica disponibilidad e ingresos")
    void clasificaEstados() {
        assertThat(EstadoReserva.CONFIRMADA.bloqueaDisponibilidad()).isTrue();
        assertThat(EstadoReserva.PENDIENTE_PAGO.bloqueaDisponibilidad()).isTrue();
        assertThat(EstadoReserva.CHECK_IN.bloqueaDisponibilidad()).isTrue();
        assertThat(EstadoReserva.CHECK_OUT.bloqueaDisponibilidad()).isFalse();
        assertThat(EstadoReserva.CANCELADA.bloqueaDisponibilidad()).isFalse();

        assertThat(EstadoReserva.CONFIRMADA.cuentaComoIngreso()).isTrue();
        assertThat(EstadoReserva.CHECK_IN.cuentaComoIngreso()).isTrue();
        assertThat(EstadoReserva.CHECK_OUT.cuentaComoIngreso()).isTrue();
        assertThat(EstadoReserva.PENDIENTE_PAGO.cuentaComoIngreso()).isFalse();
        assertThat(EstadoReserva.CANCELADA.cuentaComoIngreso()).isFalse();
    }
}
