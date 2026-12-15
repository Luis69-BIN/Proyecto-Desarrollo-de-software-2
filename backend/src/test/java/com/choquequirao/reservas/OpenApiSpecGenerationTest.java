package com.choquequirao.reservas;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.ActiveProfiles;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Exporta el contrato OpenAPI a {@code target/openapi.json}.
 *
 * <p>Ese archivo es el que se sube a {@code https://posope.codideep.com} para
 * generar el cliente Angular de la capa de servicios del frontend.</p>
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
class OpenApiSpecGenerationTest {

    @Autowired
    private TestRestTemplate rest;

    @Test
    @DisplayName("El contrato OpenAPI del backend se publica y se exporta")
    void exportaContratoOpenApi() throws Exception {
        ResponseEntity<String> respuesta = rest.getForEntity("/v3/api-docs", String.class);

        assertThat(respuesta.getStatusCode().is2xxSuccessful()).isTrue();
        assertThat(respuesta.getBody()).contains("\"openapi\"");

        Path destino = Path.of("target", "openapi.json");
        Files.createDirectories(destino.getParent());
        Files.writeString(destino, respuesta.getBody());
    }
}
