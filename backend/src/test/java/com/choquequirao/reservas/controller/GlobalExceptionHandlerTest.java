package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.enums.TipoHabitacion;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.ConflictoReservaException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.exception.ReglaNegocioException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import jakarta.validation.Path;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.validation.BindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    private HttpServletRequest request() {
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getRequestURI()).thenReturn("/api/prueba");
        when(request.getMethod()).thenReturn("GET");
        return request;
    }

    private void assertProblema(ResponseEntity<ProblemDetail> respuesta, HttpStatus estado, String title) {
        assertThat(respuesta.getStatusCode()).isEqualTo(estado);
        assertThat(respuesta.getBody()).isNotNull();
        assertThat(respuesta.getBody().getTitle()).isEqualTo(title);
        assertThat(respuesta.getBody().getInstance()).hasToString("/api/prueba");
    }

    @Test
    @DisplayName("404 para recurso no encontrado")
    void noEncontrado() {
        var respuesta = handler.noEncontrado(new RecursoNoEncontradoException("No existe"), request());
        assertProblema(respuesta, HttpStatus.NOT_FOUND, "Recurso no encontrado");
    }

    @Test
    @DisplayName("409 con habitaciones libres para conflicto de reserva")
    void conflictoReservaIncluyeHabitacionesLibres() {
        Habitacion libre = new Habitacion();
        libre.setId(5L);
        libre.setNumero("202");
        libre.setTipo(TipoHabitacion.DOBLE);
        libre.setPrecioPorNoche(new BigDecimal("150.00"));

        var respuesta = handler.conflictoReserva(
                new ConflictoReservaException("Cruce", List.of(libre)), request());

        assertProblema(respuesta, HttpStatus.CONFLICT, "Conflicto de disponibilidad");
        assertThat(respuesta.getBody().getProperties()).containsKey("habitacionesLibres");
    }

    @Test
    @DisplayName("409 para conflicto genérico")
    void conflictoGenerico() {
        var respuesta = handler.conflicto(new ConflictoException("Conflicto"), request());
        assertProblema(respuesta, HttpStatus.CONFLICT, "Conflicto");
    }

    @Test
    @DisplayName("400 para regla de negocio")
    void reglaNegocio() {
        var respuesta = handler.reglaNegocio(new ReglaNegocioException("Regla"), request());
        assertProblema(respuesta, HttpStatus.BAD_REQUEST, "Regla de negocio incumplida");
    }

    @Test
    @DisplayName("400 con errores por campo en validación de argumentos")
    void validacionDeArgumentos() {
        MethodArgumentNotValidException ex = mock(MethodArgumentNotValidException.class);
        BindingResult binding = mock(BindingResult.class);
        when(ex.getBindingResult()).thenReturn(binding);
        when(binding.getFieldErrors()).thenReturn(List.of(
                new FieldError("request", "numero", "obligatorio")));

        var respuesta = handler.validacion(ex, request());

        assertProblema(respuesta, HttpStatus.BAD_REQUEST, "Datos inválidos");
        assertThat(respuesta.getBody().getProperties()).containsKey("errores");
    }

    @Test
    @DisplayName("400 con errores por restricción de parámetros")
    void restriccionDeParametros() {
        @SuppressWarnings("unchecked")
        ConstraintViolation<Object> violacion = mock(ConstraintViolation.class);
        Path path = mock(Path.class);
        when(path.toString()).thenReturn("id");
        when(violacion.getPropertyPath()).thenReturn(path);
        when(violacion.getMessage()).thenReturn("inválido");

        var respuesta = handler.restriccion(
                new ConstraintViolationException(Set.of(violacion)), request());

        assertProblema(respuesta, HttpStatus.BAD_REQUEST, "Datos inválidos");
        assertThat(respuesta.getBody().getProperties().get("errores")).isNotNull();
    }

    @Test
    @DisplayName("400 para solicitudes ilegibles o parámetros faltantes")
    void solicitudInvalida() {
        var respuesta = handler.solicitudInvalida(
                new MissingServletRequestParameterException("id", "Long"), request());
        assertProblema(respuesta, HttpStatus.BAD_REQUEST, "Solicitud inválida");

        var respuesta2 = handler.solicitudInvalida(
                mock(HttpMessageNotReadableException.class), request());
        assertProblema(respuesta2, HttpStatus.BAD_REQUEST, "Solicitud inválida");

        var respuesta3 = handler.solicitudInvalida(
                mock(MethodArgumentTypeMismatchException.class), request());
        assertProblema(respuesta3, HttpStatus.BAD_REQUEST, "Solicitud inválida");
    }

    @Test
    @DisplayName("404 para ruta inexistente")
    void rutaInexistente() {
        var respuesta = handler.recursoInexistente(
                mock(NoResourceFoundException.class), request());
        assertProblema(respuesta, HttpStatus.NOT_FOUND, "Recurso no encontrado");
    }

    @Test
    @DisplayName("405 para método HTTP no soportado")
    void metodoNoSoportado() {
        var respuesta = handler.metodoNoSoportado(
                new HttpRequestMethodNotSupportedException("PATCH"), request());
        assertProblema(respuesta, HttpStatus.METHOD_NOT_ALLOWED, "Método no permitido");
    }

    @Test
    @DisplayName("409 para violación de integridad")
    void integridad() {
        var respuesta = handler.integridad(
                new DataIntegrityViolationException("duplicado"), request());
        assertProblema(respuesta, HttpStatus.CONFLICT, "Conflicto de datos");
    }

    @Test
    @DisplayName("403 para acceso denegado")
    void accesoDenegado() {
        var respuesta = handler.accesoDenegado(new AccessDeniedException("denegado"), request());
        assertProblema(respuesta, HttpStatus.FORBIDDEN, "Acceso denegado");
    }

    @Test
    @DisplayName("401 para no autenticado")
    void noAutenticado() {
        var respuesta = handler.noAutenticado(new BadCredentialsException("bad"), request());
        assertProblema(respuesta, HttpStatus.UNAUTHORIZED, "No autenticado");
    }

    @Test
    @DisplayName("500 para un error inesperado")
    void errorInesperado() {
        var respuesta = handler.inesperado(new IllegalStateException("boom"), request());
        assertProblema(respuesta, HttpStatus.INTERNAL_SERVER_ERROR, "Error interno");
    }
}
