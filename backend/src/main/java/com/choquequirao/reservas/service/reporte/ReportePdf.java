package com.choquequirao.reservas.service.reporte;

import java.util.Arrays;
import java.util.Objects;

public record ReportePdf(
        byte[] contenido,
        String nombreArchivo
) {

    @Override
    public boolean equals(Object o) {
        if (this == o) {
            return true;
        }
        if (!(o instanceof ReportePdf)) {
            return false;
        }
        ReportePdf other = (ReportePdf) o;
        return Arrays.equals(contenido, other.contenido)
                && Objects.equals(nombreArchivo, other.nombreArchivo);
    }

    @Override
    public int hashCode() {
        return Objects.hash(Arrays.hashCode(contenido), nombreArchivo);
    }

    @Override
    public String toString() {
        return "ReportePdf[contenido=" + Arrays.toString(contenido) + ", nombreArchivo=" + nombreArchivo + "]";
    }
}
