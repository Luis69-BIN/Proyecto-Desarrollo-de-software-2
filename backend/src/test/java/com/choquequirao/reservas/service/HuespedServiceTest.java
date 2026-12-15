package com.choquequirao.reservas.service;

import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.repository.HuespedRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.dto.huesped.HuespedRequest;
import com.choquequirao.reservas.dto.huesped.HuespedResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HuespedServiceTest {

    @Mock
    private HuespedRepository huespedRepository;

    @Mock
    private ReservaRepository reservaRepository;

    @InjectMocks
    private HuespedService huespedService;

    private Huesped huesped;

    @BeforeEach
    void setUp() {
        huesped = new Huesped();
        huesped.setId(1L);
        huesped.setNombreCompleto("Ana Pérez");
        huesped.setDni("12345678");
        huesped.setTelefono("987654321");
        huesped.setLugarProcedencia("Cusco");
    }

    private HuespedRequest request(String nombre, String dni) {
        return new HuespedRequest(nombre, dni, "987654321", "Cusco");
    }

    @Test
    @DisplayName("Listar sin búsqueda devuelve todos ordenados por nombre")
    void listarSinBusqueda() {
        when(huespedRepository.findAllByOrderByNombreCompletoAsc()).thenReturn(List.of(huesped));

        List<HuespedResponse> respuesta = huespedService.listar(null);

        assertThat(respuesta).hasSize(1);
        assertThat(respuesta.get(0).nombreCompleto()).isEqualTo("Ana Pérez");
    }

    @Test
    @DisplayName("Listar con búsqueda en blanco usa el listado completo")
    void listarBusquedaBlanca() {
        when(huespedRepository.findAllByOrderByNombreCompletoAsc()).thenReturn(List.of(huesped));

        List<HuespedResponse> respuesta = huespedService.listar("   ");

        assertThat(respuesta).hasSize(1);
        verify(huespedRepository).findAllByOrderByNombreCompletoAsc();
    }

    @Test
    @DisplayName("Listar con texto usa la búsqueda recortada")
    void listarConTexto() {
        when(huespedRepository.buscar("ana")).thenReturn(List.of(huesped));

        List<HuespedResponse> respuesta = huespedService.listar("  ana  ");

        assertThat(respuesta).hasSize(1);
        verify(huespedRepository).buscar("ana");
    }

    @Test
    @DisplayName("Obtener devuelve el huésped existente")
    void obtenerExistente() {
        when(huespedRepository.findById(1L)).thenReturn(Optional.of(huesped));

        assertThat(huespedService.obtener(1L).dni()).isEqualTo("12345678");
    }

    @Test
    @DisplayName("Obtener un huésped inexistente lanza 404")
    void obtenerInexistente() {
        when(huespedRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> huespedService.obtener(99L))
                .isInstanceOf(RecursoNoEncontradoException.class)
                .hasMessageContaining("99");
    }

    @Test
    @DisplayName("Crear normaliza los textos y guarda")
    void crearNormaliza() {
        when(huespedRepository.existsByDni("12345678")).thenReturn(false);
        when(huespedRepository.save(any(Huesped.class))).thenAnswer(inv -> {
            Huesped guardado = inv.getArgument(0);
            guardado.setId(1L);
            return guardado;
        });

        HuespedResponse respuesta = huespedService.crear(request("  Ana Pérez ", " 12345678 "));

        assertThat(respuesta.nombreCompleto()).isEqualTo("Ana Pérez");
        assertThat(respuesta.dni()).isEqualTo("12345678");
        verify(huespedRepository).save(any(Huesped.class));
    }

    @Test
    @DisplayName("Crear con DNI duplicado lanza conflicto")
    void crearDuplicadoFalla() {
        when(huespedRepository.existsByDni("12345678")).thenReturn(true);

        assertThatThrownBy(() -> huespedService.crear(request("Ana", "12345678")))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("12345678");

        verify(huespedRepository, never()).save(any(Huesped.class));
    }

    @Test
    @DisplayName("Crear con DNI nulo no rompe la normalización")
    void crearDniNulo() {
        when(huespedRepository.existsByDni("")).thenReturn(false);
        when(huespedRepository.save(any(Huesped.class))).thenAnswer(inv -> inv.getArgument(0));

        HuespedResponse respuesta = huespedService.crear(request("Ana", null));

        assertThat(respuesta.dni()).isEmpty();
    }

    @Test
    @DisplayName("Actualizar modifica los datos del huésped")
    void actualizarDatos() {
        when(huespedRepository.findById(1L)).thenReturn(Optional.of(huesped));
        when(huespedRepository.existsByDniAndIdNot("87654321", 1L)).thenReturn(false);

        HuespedResponse respuesta = huespedService.actualizar(1L,
                new HuespedRequest("Ana María", "87654321", "999888777", "Lima"));

        assertThat(respuesta.nombreCompleto()).isEqualTo("Ana María");
        assertThat(respuesta.dni()).isEqualTo("87654321");
        assertThat(respuesta.lugarProcedencia()).isEqualTo("Lima");
    }

    @Test
    @DisplayName("Actualizar con DNI de otro huésped lanza conflicto")
    void actualizarDuplicadoFalla() {
        when(huespedRepository.findById(1L)).thenReturn(Optional.of(huesped));
        when(huespedRepository.existsByDniAndIdNot("87654321", 1L)).thenReturn(true);

        assertThatThrownBy(() -> huespedService.actualizar(1L, request("Ana", "87654321")))
                .isInstanceOf(ConflictoException.class);
    }

    @Test
    @DisplayName("Actualizar un huésped inexistente lanza 404")
    void actualizarInexistente() {
        when(huespedRepository.findById(7L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> huespedService.actualizar(7L, request("Ana", "12345678")))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    @DisplayName("Eliminar un huésped sin reservas lo borra")
    void eliminarSinReservas() {
        when(huespedRepository.findById(1L)).thenReturn(Optional.of(huesped));
        when(reservaRepository.existsByHuespedId(1L)).thenReturn(false);

        huespedService.eliminar(1L);

        verify(huespedRepository).delete(huesped);
    }

    @Test
    @DisplayName("Eliminar un huésped con reservas lanza conflicto")
    void eliminarConReservasFalla() {
        when(huespedRepository.findById(1L)).thenReturn(Optional.of(huesped));
        when(reservaRepository.existsByHuespedId(1L)).thenReturn(true);

        assertThatThrownBy(() -> huespedService.eliminar(1L))
                .isInstanceOf(ConflictoException.class)
                .hasMessageContaining("reservas");

        verify(huespedRepository, never()).delete(any(Huesped.class));
    }
}
