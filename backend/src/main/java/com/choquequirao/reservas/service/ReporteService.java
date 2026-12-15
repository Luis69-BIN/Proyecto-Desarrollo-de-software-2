package com.choquequirao.reservas.service;

import com.choquequirao.reservas.config.properties.ReportProperties;
import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import com.choquequirao.reservas.domain.validation.ValidadorFechas;
import com.choquequirao.reservas.repository.HabitacionRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.service.reporte.DetalleReporte;
import com.choquequirao.reservas.service.reporte.ReporteOcupacionData;
import com.choquequirao.reservas.service.reporte.ReportePdf;
import lombok.RequiredArgsConstructor;
import org.openpdf.text.Document;
import org.openpdf.text.DocumentException;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.FontFactory;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.pdf.ColumnText;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfPageEventHelper;
import org.openpdf.text.pdf.PdfWriter;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReporteService {

    private static final int MAX_DIAS_REPORTE = 366;
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final DateTimeFormatter FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter NOMBRE_ARCHIVO = DateTimeFormatter.BASIC_ISO_DATE;

    private static final Color AZUL = new Color(20, 62, 98);
    private static final Color GRIS = new Color(100, 100, 100);
    private static final Color FONDO_SUAVE = new Color(242, 247, 252);
    private static final Color BORDE = new Color(205, 219, 232);
    private static final Color CABECERA_TABLA = new Color(20, 62, 98);

    private final ReservaRepository reservaRepository;
    private final HabitacionRepository habitacionRepository;
    private final ReportProperties reportProperties;

    public ReporteOcupacionData calcular(LocalDate fechaInicio, LocalDate fechaFin, String usuario) {
        long nochesPeriodo = ValidadorFechas.validar(fechaInicio, fechaFin, MAX_DIAS_REPORTE);
        long totalHabitaciones = habitacionRepository.count();
        long nochesDisponibles = totalHabitaciones * nochesPeriodo;

        List<Reserva> reservas = reservaRepository.findParaReporte(
                fechaInicio, fechaFin, EstadoReserva.QUE_OCUPAN);

        long nochesOcupadas = 0L;
        BigDecimal ingresos = BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        List<DetalleReporte> detalles = new ArrayList<>();

        for (Reserva reserva : reservas) {
            LocalDate desde = reserva.getFechaInicio().isBefore(fechaInicio)
                    ? fechaInicio : reserva.getFechaInicio();
            LocalDate hasta = reserva.getFechaFin().isAfter(fechaFin)
                    ? fechaFin : reserva.getFechaFin();
            long nochesEnPeriodo = ChronoUnit.DAYS.between(desde, hasta);
            if (nochesEnPeriodo <= 0) {
                continue;
            }

            BigDecimal importe = reserva.getPrecioPorNoche()
                    .multiply(BigDecimal.valueOf(nochesEnPeriodo))
                    .setScale(2, RoundingMode.HALF_UP);

            nochesOcupadas += nochesEnPeriodo;
            if (reserva.getEstado().cuentaComoIngreso()) {
                ingresos = ingresos.add(importe);
            }

            detalles.add(new DetalleReporte(
                    reserva.getId(),
                    reserva.getHuesped().getNombreCompleto(),
                    reserva.getHuesped().getDni(),
                    reserva.getHabitacion().getNumero(),
                    reserva.getFechaInicio(),
                    reserva.getFechaFin(),
                    nochesEnPeriodo,
                    reserva.getEstado(),
                    reserva.getEstado().cuentaComoIngreso()
                            ? importe
                            : BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP)
            ));
        }

        BigDecimal porcentaje = calcularPorcentaje(nochesOcupadas, nochesDisponibles);

        return new ReporteOcupacionData(
                fechaInicio,
                fechaFin,
                totalHabitaciones,
                nochesDisponibles,
                nochesOcupadas,
                porcentaje,
                ingresos,
                List.copyOf(detalles),
                LocalDateTime.now(),
                usuario
        );
    }

    public ReportePdf generar(LocalDate fechaInicio, LocalDate fechaFin, String usuario) {
        ReporteOcupacionData data = calcular(fechaInicio, fechaFin, usuario);
        String nombre = "reporte-ocupacion-%s-%s.pdf".formatted(
                data.fechaInicio().format(NOMBRE_ARCHIVO),
                data.fechaFin().format(NOMBRE_ARCHIVO));
        return new ReportePdf(render(data), nombre);
    }

    private BigDecimal calcularPorcentaje(long ocupadas, long disponibles) {
        if (disponibles <= 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal porcentaje = BigDecimal.valueOf(ocupadas * 100.0 / disponibles)
                .setScale(2, RoundingMode.HALF_UP);
        BigDecimal cien = BigDecimal.valueOf(100).setScale(2, RoundingMode.HALF_UP);
        return porcentaje.min(cien);
    }

    private byte[] render(ReporteOcupacionData data) {
        Document document = new Document(PageSize.A4, 40, 40, 45, 55);
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        try {
            PdfWriter writer = PdfWriter.getInstance(document, out);
            writer.setPageEvent(new PieDePagina());
            document.open();

            Font marca = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8, GRIS);
            Font titulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, AZUL);
            Font subtitulo = FontFactory.getFont(FontFactory.HELVETICA, 9, GRIS);
            Font seccion = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 12, AZUL);
            Font normal = FontFactory.getFont(FontFactory.HELVETICA, 8.5f);
            Font blanco = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 8.5f, Color.WHITE);
            Font etiqueta = FontFactory.getFont(FontFactory.HELVETICA, 8, GRIS);
            Font valor = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, AZUL);

            Paragraph cabecera = new Paragraph(reportProperties.nombreHostal().toUpperCase(), marca);
            cabecera.setSpacingAfter(2);
            document.add(cabecera);

            Paragraph tituloDoc = new Paragraph("Reporte de Ocupación e Ingresos", titulo);
            tituloDoc.setSpacingAfter(2);
            document.add(tituloDoc);

            document.add(new Paragraph(reportProperties.direccion(), subtitulo));
            document.add(new Paragraph(
                    "Periodo: %s al %s   |   Generado: %s   |   Usuario: %s".formatted(
                            data.fechaInicio().format(FECHA),
                            data.fechaFin().format(FECHA),
                            data.generadoEn().format(FECHA_HORA),
                            data.generadoPor()),
                    subtitulo));

            PdfPTable kpis = new PdfPTable(new float[]{1, 1, 1});
            kpis.setWidthPercentage(100);
            kpis.setSpacingBefore(14);
            kpis.setSpacingAfter(16);
            agregarKpi(kpis, "Habitaciones registradas", String.valueOf(data.totalHabitaciones()), etiqueta, valor);
            agregarKpi(kpis, "Noches disponibles", String.valueOf(data.nochesDisponibles()), etiqueta, valor);
            agregarKpi(kpis, "Noches ocupadas", String.valueOf(data.nochesOcupadas()), etiqueta, valor);
            agregarKpi(kpis, "Ocupación del periodo", data.porcentajeOcupacion() + " %", etiqueta, valor);
            agregarKpi(kpis, "Ingresos del periodo", "S/ " + data.ingresosTotales().toPlainString(), etiqueta, valor);
            agregarKpi(kpis, "Reservas incluidas", String.valueOf(data.detalles().size()), etiqueta, valor);
            document.add(kpis);

            Paragraph tituloDetalle = new Paragraph("Detalle de reservas", seccion);
            tituloDetalle.setSpacingAfter(6);
            document.add(tituloDetalle);

            PdfPTable detalle = new PdfPTable(new float[]{2.9f, 1.1f, 1.0f, 1.2f, 1.2f, 0.8f, 1.4f, 1.4f});
            detalle.setWidthPercentage(100);
            detalle.setHeaderRows(1);

            String[] columnas = {"Huésped", "DNI", "Habitación", "Entrada", "Salida", "Noches", "Estado", "Importe"};
            for (String columna : columnas) {
                agregarCelda(detalle, columna, blanco, Element.ALIGN_LEFT, CABECERA_TABLA, CABECERA_TABLA);
            }

            if (data.detalles().isEmpty()) {
                PdfPCell vacia = new PdfPCell(new Phrase("No hay reservas en el periodo seleccionado", normal));
                vacia.setColspan(8);
                vacia.setPaddingLeft(6);
                vacia.setPaddingTop(8);
                vacia.setPaddingBottom(8);
                vacia.setHorizontalAlignment(Element.ALIGN_CENTER);
                detalle.addCell(vacia);
            } else {
                for (DetalleReporte item : data.detalles()) {
                    agregarCelda(detalle, item.huesped(), normal, Element.ALIGN_LEFT, null, BORDE);
                    agregarCelda(detalle, item.dni(), normal, Element.ALIGN_LEFT, null, BORDE);
                    agregarCelda(detalle, item.habitacion(), normal, Element.ALIGN_CENTER, null, BORDE);
                    agregarCelda(detalle, item.fechaInicio().format(FECHA), normal, Element.ALIGN_CENTER, null, BORDE);
                    agregarCelda(detalle, item.fechaFin().format(FECHA), normal, Element.ALIGN_CENTER, null, BORDE);
                    agregarCelda(detalle, String.valueOf(item.nochesEnPeriodo()), normal, Element.ALIGN_CENTER, null, BORDE);
                    agregarCelda(detalle, item.estado().name(), normal, Element.ALIGN_CENTER, null, BORDE);
                    agregarCelda(detalle, "S/ " + item.importe().toPlainString(), normal, Element.ALIGN_RIGHT, null, BORDE);
                }
            }
            document.add(detalle);

            Paragraph nota = new Paragraph(
                    "Nota: la ocupación incluye reservas CONFIRMADA, PENDIENTE_PAGO, CHECK_IN y CHECK_OUT. "
                            + "Los ingresos solo consideran reservas CONFIRMADA, CHECK_IN y CHECK_OUT; "
                            + "las reservas PENDIENTE_PAGO no se contabilizan como ingreso.",
                    subtitulo);
            nota.setSpacingBefore(10);
            document.add(nota);

            Paragraph firma = new Paragraph("Documento generado automáticamente por Reservas Choquequirao v1.0", subtitulo);
            firma.setAlignment(Element.ALIGN_CENTER);
            firma.setSpacingBefore(18);
            document.add(firma);

            document.close();
        } catch (DocumentException ex) {
            throw new IllegalStateException("No se pudo generar el reporte PDF", ex);
        }

        return out.toByteArray();
    }

    private void agregarKpi(PdfPTable tabla, String etiquetaTexto, String valorTexto,
                            Font etiquetaFont, Font valorFont) {
        PdfPCell celda = new PdfPCell();
        celda.setPaddingLeft(9);
        celda.setPaddingRight(9);
        celda.setPaddingTop(7);
        celda.setPaddingBottom(7);
        celda.setBackgroundColor(FONDO_SUAVE);
        celda.setBorderColor(BORDE);

        Paragraph etiqueta = new Paragraph(etiquetaTexto, etiquetaFont);
        etiqueta.setSpacingAfter(3);
        celda.addElement(etiqueta);
        celda.addElement(new Paragraph(valorTexto, valorFont));
        tabla.addCell(celda);
    }

    private void agregarCelda(PdfPTable tabla, String texto, Font font, int alineacion,
                              Color fondo, Color borde) {
        PdfPCell celda = new PdfPCell(new Phrase(texto, font));
        celda.setHorizontalAlignment(alineacion);
        celda.setPaddingLeft(5);
        celda.setPaddingRight(5);
        celda.setPaddingTop(4);
        celda.setPaddingBottom(4);
        if (fondo != null) {
            celda.setBackgroundColor(fondo);
        }
        if (borde != null) {
            celda.setBorderColor(borde);
        }
        tabla.addCell(celda);
    }

    private static class PieDePagina extends PdfPageEventHelper {
        private final Font font = FontFactory.getFont(FontFactory.HELVETICA, 7.5f, GRIS);

        @Override
        public void onEndPage(PdfWriter writer, Document document) {
            ColumnText.showTextAligned(
                    writer.getDirectContent(),
                    Element.ALIGN_RIGHT,
                    new Phrase("Página " + writer.getPageNumber(), font),
                    document.right(),
                    document.bottom() - 14,
                    0);
        }
    }
}
