package com.choquequirao.reservas.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.reportes")
public record ReportProperties(
        String nombreHostal,
        String direccion
) {
}
