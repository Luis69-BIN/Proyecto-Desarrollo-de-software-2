package com.choquequirao.reservas.service;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.exception.ReglaNegocioException;
import com.choquequirao.reservas.repository.HabitacionRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.dto.habitacion.HabitacionRequest;
import com.choquequirao.reservas.dto.habitacion.HabitacionResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HabitacionServiceTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 4, 1);
    private static final LocalDate FIN = LocalDate.of(2026, 4, 4);

    @Mock
    private HabitacionRepository habitacionRepository;

    @Mock
    private ReservaRepository reservaRepository;

    @InjectMocks
    private HabitacionService habitacionService;

    private Habitacion habitacion;

    @BeforeEach
    void setUp() {
        habitacion = new Habitacion();
        habitacion.setId(1L);
        habitacion.setNumero("101");
        habitacion.setTipo(TipoHabitacion.DOBLE);
        habitacion.setPrecioPorNoche(new BigDecimal("120.50"));
        habitacion.setEstado(EstadoHabitacion.DISPONIBLE);
    }

    @Test
    @DisplayName("Listar sin filtro devuelve todas ordenadas por número")
    void listarSinFiltro() {
        when(habitacionRepository.findAllByOrderByNumeroAsc()).thenReturn(List.of(habitacion));

        List<HabitacionResponse> respuesta = habitacionService.listar(null);

        assertThat(respuesta).hasSize(1);
        assertThat(respuesta.get(0).numero()).isEqualTo("101");
    }

    @Test
    @DisplayName("Listar con filtro usa la consulta por estado")
    void listarConFiltro() {
        when(habitacionRepository.findByEstadoOrderByNumeroAsc(EstadoHabitacion.MANTENIMIENTO))
                .thenReturn(List.of(habitacion));

        List<HabitacionResponse> respuesta = habitacionService.listar(EstadoHabitacion.MANTENIMIENTO);

        assertThat(respuesta).hasSize(1);
        verify(habitacionRepository).findByEstadoOrderByNumeroAsc(EstadoHabitacion.MANTENIMIENTO);
    }

    @Test
    @DisplayName("Obtener devuelve la habitación existente")
    void obtenerExistente() {
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));

        assertThat(habitacionService.obtener(1L).numero()).isEqualTo("101");
    }

    @Test
    @DisplayName("Obtener una habitación inexistente lanza 404")
    void obtenerInexistente() {
        when(habitacionRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> habitacionService.obtener(99L))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessageContaining("99");
    }

    @Test
    @DisplayName("Disponibles delega en el repositorio con estados activos y mantenimiento excluido")
    void disponiblesDelegaEnRepositorio() {
        when(habitacionRepository.findDisponiblesEnRango(eq(INICIO), eq(FIN), anyCollection(),
                eq(EstadoHabitacion.MANTENIMIENTO))).thenReturn(List.of(habitacion));

        List<HabitacionResponse> respuesta = habitacionService.disponibles(INICIO, FIN);

        assertThat(respuesta).hasSize(1);
        verify(habitacionRepository).findDisponiblesEnRango(eq(INICIO), eq(FIN), anyCollection(),
                eq(EstadoHabitacion.MANTENIMIENTO));
    }

    @Test
    @DisplayName("Disponibles valida el rango de fechas")
    void disponiblesValidaRango() {
        assertThatThrownBy(() -> habitacionService.disponibles(FIN, INICIO))
                .isInstanceOf(ReglaNegocioException.class);

        verify(habitacionRepository, never()).findDisponiblesEnRango(any(), any(), anyCollection(), any());
    }

    @Test
    @DisplayName("Crear normaliza el número a mayúsculas y guarda")
    void crearNormalizaNumero() {
        when(habitacionRepository.existsByNumeroIgnoreCase("101")).thenReturn(false);
        when(habitacionRepository.save(any(Habitacion.class))).thenAnswer(inv -> {
            Habitacion guardada = inv.getArgument(0);
            guardada.setId(1L);
            return guardada;
        });

        HabitacionResponse respuesta = habitacionService.crear(
                new HabitacionRequest(" 101 ", TipoHabitacion.DOBLE, new BigDecimal("120.50"), null));

        assertThat(respuesta.numero()).isEqualTo("101");
        assertThat(respuesta.estado()).isEqualTo(EstadoHabitacion.DISPONIBLE);
        verify(habitacionRepository).save(any(Habitacion.class));
    }

    @Test
    @DisplayName("Crear con número duplicado lanza conflicto")
    void crearDuplicadoFalla() {
        when(habitacionRepository.existsByNumeroIgnoreCase("101")).thenReturn(true);

        assertThatThrownBy(() -> habitacionService.crear(
                new HabitacionRequest("101", TipoHabitacion.DOBLE, new BigDecimal("120.50"), null)))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("101");

        verify(habitacionRepository, never()).save(any(Habitacion.class));
    }

    @Test
    @DisplayName("Crear con número nulo no rompe la normalización")
    void crearNumeroNulo() {
        when(habitacionRepository.existsByNumeroIgnoreCase("")).thenReturn(false);
        when(habitacionRepository.save(any(Habitacion.class))).thenAnswer(inv -> inv.getArgument(0));

        HabitacionResponse respuesta = habitacionService.crear(
                new HabitacionRequest(null, TipoHabitacion.PERSONAL, new BigDecimal("90.00"),
                        EstadoHabitacion.LIMPIEZA));

        assertThat(respuesta.numero()).isEmpty();
        assertThat(respuesta.estado()).isEqualTo(EstadoHabitacion.LIMPIEZA);
    }

    @Test
    @DisplayName("Actualizar cambia todos los campos y conserva estado si viene nulo")
    void actualizarDatos() {
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));
        when(habitacionRepository.existsByNumeroIgnoreCaseAndIdNot("102", 1L)).thenReturn(false);

        HabitacionResponse respuesta = habitacionService.actualizar(1L,
                new HabitacionRequest("102", TipoHabitacion.MATRIMONIAL, new BigDecimal("150.00"), null));

        assertThat(respuesta.numero()).isEqualTo("102");
        assertThat(respuesta.tipo()).isEqualTo(TipoHabitacion.MATRIMONIAL);
        assertThat(respuesta.estado()).isEqualTo(EstadoHabitacion.DISPONIBLE);
    }

    @Test
    @DisplayName("Actualizar con número de otra habitación lanza conflicto")
    void actualizarDuplicadoFalla() {
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));
        when(habitacionRepository.existsByNumeroIgnoreCaseAndIdNot("102", 1L)).thenReturn(true);

        assertThatThrownBy(() -> habitacionService.actualizar(1L,
                new HabitacionRequest("102", TipoHabitacion.DOBLE, new BigDecimal("120.50"), null)))
                .isInstanceOf(ConflictoException.class);
    }

    @Test
    @DisplayName("Actualizar una habitación inexistente lanza 404")
    void actualizarInexistente() {
        when(habitacionRepository.findById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> habitacionService.actualizar(7L,
                new HabitacionRequest("102", TipoHabitacion.DOBLE, new BigDecimal("120.50"), null)))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    @DisplayName("Cambiar estado a mantenimiento una habitación ocupada lanza conflicto")
    void ocupadaNoVaAMantenimiento() {
        habitacion.setEstado(EstadoHabitacion.OCUPADA);
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));

        assertThatThrownBy(() -> habitacionService.cambiarEstado(1L, EstadoHabitacion.MANTENIMIENTO))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("mantenimiento");
    }

    @Test
    @DisplayName("Cambiar estado de una habitación libre funciona")
    void cambiarEstadoLibre() {
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));

        HabitacionResponse respuesta = habitacionService.cambiarEstado(1L, EstadoHabitacion.LIMPIEZA);

        assertThat(respuesta.estado()).isEqualTo(EstadoHabitacion.LIMPIEZA);
    }

    @Test
    @DisplayName("Eliminar una habitación sin reservas la borra")
    void eliminarSinReservas() {
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));
        when(reservaRepository.existsByHabitacionId(1L)).thenReturn(false);

        habitacionService.eliminar(1L);

        verify(habitacionRepository).delete(habitacion);
    }

    @Test
    @DisplayName("Eliminar una habitación con reservas lanza conflicto")
    void eliminarConReservasFalla() {
        when(habitacionRepository.findById(1L)).thenReturn(Optional.of(habitacion));
        when(reservaRepository.existsByHabitacionId(1L)).thenReturn(true);

        assertThatThrownBy(() -> habitacionService.eliminar(1L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("reservas");

        verify(habitacionRepository, never()).delete(any(Habitacion.class));
    }
}
