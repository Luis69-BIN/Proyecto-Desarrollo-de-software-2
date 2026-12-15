package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.config.properties.CorsProperties;
import com.choquequirao.reservas.config.properties.SecurityProperties;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

import java.util.List;

/**
 * Propiedades mínimas para levantar {@code SecurityConfig} en pruebas de capa web.
 */
@TestConfiguration
public class TestSecurityProperties {

    @Bean
    public SecurityProperties securityProperties() {
        return new SecurityProperties(
                "http://localhost:0/realms/test",
                "http://localhost:0/realms/test/protocol/openid-connect/certs",
                "choquequirao-backend");
    }

    @Bean
    public CorsProperties corsProperties() {
        return new CorsProperties(List.of("http://localhost:4200"));
    }
}
