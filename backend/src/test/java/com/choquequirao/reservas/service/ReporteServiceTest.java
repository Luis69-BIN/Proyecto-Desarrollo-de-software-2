package com.choquequirao.reservas.service;

import com.choquequirao.reservas.config.properties.ReportProperties;
import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.repository.HabitacionRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.service.reporte.DetalleReporte;
import com.choquequirao.reservas.service.reporte.ReporteOcupacionData;
import com.choquequirao.reservas.service.reporte.ReportePdf;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ReporteServiceTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 1, 1);
    private static final LocalDate FIN = LocalDate.of(2026, 1, 11);

    @Mock
    private ReservaRepository reservaRepository;

    @Mock
    private HabitacionRepository habitacionRepository;

    private ReporteService reporteService;

    @BeforeEach
    void setUp() {
        reporteService = new ReporteService(
                reservaRepository,
                habitacionRepository,
                new ReportProperties("Hostal Choquequirao", "Abancay, Apurímac - Perú"));
    }

    @Test
    @DisplayName("Calcula ocupación prorrateada por noches y excluye PENDIENTE_PAGO de los ingresos")
    void calculaOcupacionEIngresos() {
        when(habitacionRepository.count()).thenReturn(3L);
        when(reservaRepository.findParaReporte(eq(INICIO), eq(FIN), anyCollection()))
                .thenReturn(List.of(
                        reserva("101", "Ana Pérez", "11111111", EstadoReserva.CONFIRMADA,
                                INICIO, INICIO.plusDays(5), "100.00"),
                        reserva("102", "Luis Gómez", "22222222", EstadoReserva.PENDIENTE_PAGO,
                                INICIO.plusDays(3), INICIO.plusDays(8), "80.00"),
                        reserva("103", "Eva Rojas", "33333333", EstadoReserva.CHECK_OUT,
                                INICIO.plusDays(8), INICIO.plusDays(14), "50.00")));

        ReporteOcupacionData data = reporteService.calcular(INICIO, FIN, "admin");

        assertThat(data.totalHabitaciones()).isEqualTo(3);
        assertThat(data.nochesDisponibles()).isEqualTo(30);
        // 5 (CONFIRMADA) + 5 (PENDIENTE_PAGO) + 2 (CHECK_OUT recortado al periodo)
        assertThat(data.nochesOcupadas()).isEqualTo(12);
        assertThat(data.porcentajeOcupacion()).isEqualByComparingTo("40.00");
        // 500 + 0 (pendiente de pago) + 100 = 600
        assertThat(data.ingresosTotales()).isEqualByComparingTo("600.00");
        assertThat(data.detalles()).hasSize(3);

        DetalleReporte pendiente = data.detalles().stream()
                .filter(d -> d.estado() == EstadoReserva.PENDIENTE_PAGO)
                .findFirst()
                .orElseThrow();
        assertThat(pendiente.nochesEnPeriodo()).isEqualTo(5);
        assertThat(pendiente.importe()).isEqualByComparingTo("0.00");

        DetalleReporte recortado = data.detalles().stream()
                .filter(d -> d.habitacion().equals("103"))
                .findFirst()
                .orElseThrow();
        assertThat(recortado.nochesEnPeriodo()).isEqualTo(2);
        assertThat(recortado.importe()).isEqualByComparingTo("100.00");
    }

    @Test
    @DisplayName("Sin habitaciones registradas la ocupación es 0 % y no divide entre cero")
    void sinHabitacionesNoDivideEntreCero() {
        when(habitacionRepository.count()).thenReturn(0L);
        when(reservaRepository.findParaReporte(any(), any(), anyCollection())).thenReturn(List.of());

        ReporteOcupacionData data = reporteService.calcular(INICIO, FIN, "admin");

        assertThat(data.nochesDisponibles()).isZero();
        assertThat(data.porcentajeOcupacion()).isEqualByComparingTo("0.00");
        assertThat(data.ingresosTotales()).isEqualByComparingTo("0.00");
    }

    @Test
    @DisplayName("El PDF generado es un documento válido y su nombre incluye el periodo")
    void generaPdfValido() {
        when(habitacionRepository.count()).thenReturn(1L);
        when(reservaRepository.findParaReporte(any(), any(), anyCollection()))
                .thenReturn(List.of(reserva("101", "Ana Pérez", "11111111", EstadoReserva.CONFIRMADA,
                        INICIO, INICIO.plusDays(2), "100.00")));

        ReportePdf pdf = reporteService.generar(INICIO, FIN, "admin");

        assertThat(pdf.nombreArchivo()).isEqualTo("reporte-ocupacion-20260101-20260111.pdf");
        assertThat(pdf.contenido()).isNotEmpty();
        assertThat(new String(pdf.contenido(), 0, 4, StandardCharsets.US_ASCII)).isEqualTo("%PDF");
    }

    private Reserva reserva(String numero, String huesped, String dni, EstadoReserva estado,
                            LocalDate inicio, LocalDate fin, String precio) {
        Habitacion habitacion = new Habitacion();
        habitacion.setId(Long.valueOf(numero));
        habitacion.setNumero(numero);
        habitacion.setTipo(TipoHabitacion.DOBLE);
        habitacion.setPrecioPorNoche(new BigDecimal(precio));

        Huesped g = new Huesped();
        g.setNombreCompleto(huesped);
        g.setDni(dni);
        g.setTelefono("987654321");
        g.setLugarProcedencia("Cusco");

        Reserva reserva = new Reserva();
        reserva.setId(Long.valueOf(numero));
        reserva.setHabitacion(habitacion);
        reserva.setHuesped(g);
        reserva.setFechaInicio(inicio);
        reserva.setFechaFin(fin);
        reserva.setEstado(estado);
        reserva.setPrecioPorNoche(new BigDecimal(precio));
        reserva.setTotal(new BigDecimal(precio));
        return reserva;
    }
}
