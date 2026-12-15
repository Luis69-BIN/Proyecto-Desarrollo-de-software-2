package com.choquequirao.reservas.config.properties;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Parámetros de validación del JWT emitido por Keycloak.
 *
 * <p>El issuer es la URL pública (la que va dentro del token) y el JWKS se obtiene
 * por la red interna de Docker. Separar ambos valores evita que el backend tenga que
 * resolver {@code localhost:8081} desde dentro del contenedor.</p>
 */
@ConfigurationProperties(prefix = "app.security")
public record SecurityProperties(
        String issuerUri,
        String jwkSetUri,
        String audience
) {
}
