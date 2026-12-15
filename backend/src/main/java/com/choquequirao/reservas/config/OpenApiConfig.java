package com.choquequirao.reservas.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String ESQUEMA = "bearerAuth";

    @Bean
    public OpenAPI apiDocumentation() {
        return new OpenAPI()
                .info(new Info()
                        .title("API Reservas Choquequirao")
                        .version("1.0.0")
                        .description("""
                                API REST del sistema de reservas del Hostal Choquequirao (Abancay).

                                Roles:
                                - ADMIN: acceso total, gestión de habitaciones, tarifas y reportes.
                                - RECEPCIONISTA: huéspedes, calendario, reservas y check-in/check-out.

                                Autenticación: OAuth2 / OpenID Connect con Keycloak (realm `choquequirao`).
                                """)
                        .contact(new Contact().name("Hostal Choquequirao").email("recepcion@choquequirao.pe"))
                        .license(new License().name("Uso académico")))
                .components(new Components().addSecuritySchemes(ESQUEMA,
                        new SecurityScheme()
                                .type(SecurityScheme.Type.HTTP)
                                .scheme("bearer")
                                .bearerFormat("JWT")
                                .description("Token JWT emitido por Keycloak")))
                .addSecurityItem(new SecurityRequirement().addList(ESQUEMA));
    }
}
