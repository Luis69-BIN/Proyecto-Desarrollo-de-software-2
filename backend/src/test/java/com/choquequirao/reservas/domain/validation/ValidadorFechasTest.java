package com.choquequirao.reservas.domain.validation;

import com.choquequirao.reservas.exception.ReglaNegocioException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ValidadorFechasTest {

    private static final LocalDate INICIO = LocalDate.of(2026, 5, 1);

    @Test
    @DisplayName("Calcula las noches de un rango semiabierto válido")
    void calculaNoches() {
        assertThat(ValidadorFechas.validar(INICIO, INICIO.plusDays(3), 10)).isEqualTo(3);
    }

    @Test
    @DisplayName("Rechaza fechas nulas")
    void rechazaNulas() {
        assertThatThrownBy(() -> ValidadorFechas.validar(null, INICIO, 10))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("obligatorias");

        assertThatThrownBy(() -> ValidadorFechas.validar(INICIO, null, 10))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("obligatorias");
    }

    @Test
    @DisplayName("Rechaza un rango con fin no posterior al inicio")
    void rechazaFinNoPosterior() {
        assertThatThrownBy(() -> ValidadorFechas.validar(INICIO, INICIO, 10))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("posterior");

        assertThatThrownBy(() -> ValidadorFechas.validar(INICIO, INICIO.minusDays(1), 10))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("posterior");
    }

    @Test
    @DisplayName("Rechaza un rango más largo que el máximo permitido")
    void rechazaRangoLargo() {
        assertThatThrownBy(() -> ValidadorFechas.validar(INICIO, INICIO.plusDays(11), 10))
                .isInstanceOf(ReglaNegocioException.class)
                .hasMessageContaining("10");
    }

    @Test
    @DisplayName("Permite exactamente el máximo de noches")
    void permiteMaximo() {
        assertThat(ValidadorFechas.validar(INICIO, INICIO.plusDays(10), 10)).isEqualTo(10);
    }
}
