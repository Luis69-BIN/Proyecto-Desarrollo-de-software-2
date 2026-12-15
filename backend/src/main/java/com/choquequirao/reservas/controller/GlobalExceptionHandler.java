package com.choquequirao.reservas.controller;

import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.ConflictoReservaException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.exception.ReglaNegocioException;
import com.choquequirao.reservas.dto.habitacion.HabitacionResumenResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.net.URI;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Traduce las excepciones de la aplicación a respuestas RFC 7807 (ProblemDetail).
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(RecursoNoEncontradoException.class)
    public ResponseEntity<ProblemDetail> noEncontrado(RecursoNoEncontradoException ex, HttpServletRequest request) {
        return construir(HttpStatus.NOT_FOUND, "Recurso no encontrado", ex.getMessage(), request, null);
    }

    @ExceptionHandler(ConflictoReservaException.class)
    public ResponseEntity<ProblemDetail> conflictoReserva(ConflictoReservaException ex, HttpServletRequest request) {
        List<HabitacionResumenResponse> libres = ex.getHabitacionesLibres().stream()
                .map(HabitacionResumenResponse::from)
                .toList();
        Map<String, Object> extra = new LinkedHashMap<>();
        extra.put("habitacionesLibres", libres);
        return construir(HttpStatus.CONFLICT, "Conflicto de disponibilidad", ex.getMessage(), request, extra);
    }

    @ExceptionHandler(ConflictoException.class)
    public ResponseEntity<ProblemDetail> conflicto(ConflictoException ex, HttpServletRequest request) {
        return construir(HttpStatus.CONFLICT, "Conflicto", ex.getMessage(), request, null);
    }

    @ExceptionHandler(ReglaNegocioException.class)
    public ResponseEntity<ProblemDetail> reglaNegocio(ReglaNegocioException ex, HttpServletRequest request) {
        return construir(HttpStatus.BAD_REQUEST, "Regla de negocio incumplida", ex.getMessage(), request, null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ProblemDetail> validacion(MethodArgumentNotValidException ex, HttpServletRequest request) {
        Map<String, Object> errores = new LinkedHashMap<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            errores.putIfAbsent(error.getField(), error.getDefaultMessage());
        }
        Map<String, Object> extra = new LinkedHashMap<>();
        extra.put("errores", errores);
        return construir(HttpStatus.BAD_REQUEST, "Datos inválidos",
                "La solicitud contiene campos inválidos", request, extra);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ProblemDetail> restriccion(ConstraintViolationException ex, HttpServletRequest request) {
        Map<String, Object> errores = new LinkedHashMap<>();
        ex.getConstraintViolations().forEach(v ->
                errores.putIfAbsent(v.getPropertyPath().toString(), v.getMessage()));
        Map<String, Object> extra = new LinkedHashMap<>();
        extra.put("errores", errores);
        return construir(HttpStatus.BAD_REQUEST, "Datos inválidos", ex.getMessage(), request, extra);
    }

    @ExceptionHandler({
            HttpMessageNotReadableException.class,
            MissingServletRequestParameterException.class,
            MethodArgumentTypeMismatchException.class
    })
    public ResponseEntity<ProblemDetail> solicitudInvalida(Exception ex, HttpServletRequest request) {
        return construir(HttpStatus.BAD_REQUEST, "Solicitud inválida",
                "No fue posible interpretar los datos enviados", request, null);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<ProblemDetail> recursoInexistente(NoResourceFoundException ex, HttpServletRequest request) {
        return construir(HttpStatus.NOT_FOUND, "Recurso no encontrado",
                "La ruta solicitada no existe", request, null);
    }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ProblemDetail> metodoNoSoportado(HttpRequestMethodNotSupportedException ex,
                                                           HttpServletRequest request) {
        return construir(HttpStatus.METHOD_NOT_ALLOWED, "Método no permitido",
                "El método HTTP no está soportado para esta ruta", request, null);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ProblemDetail> integridad(DataIntegrityViolationException ex, HttpServletRequest request) {
        return construir(HttpStatus.CONFLICT, "Conflicto de datos",
                "La operación viola una restricción de integridad de la base de datos", request, null);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ProblemDetail> accesoDenegado(AccessDeniedException ex, HttpServletRequest request) {
        return construir(HttpStatus.FORBIDDEN, "Acceso denegado",
                "El usuario no tiene permisos para realizar esta operación", request, null);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ProblemDetail> noAutenticado(AuthenticationException ex, HttpServletRequest request) {
        return construir(HttpStatus.UNAUTHORIZED, "No autenticado",
                "Se requiere un token válido para acceder al recurso", request, null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ProblemDetail> inesperado(Exception ex, HttpServletRequest request) {
        log.error("Error no controlado en {} {}", request.getMethod(), request.getRequestURI(), ex);
        return construir(HttpStatus.INTERNAL_SERVER_ERROR, "Error interno",
                "Ocurrió un error inesperado al procesar la solicitud", request, null);
    }

    private ResponseEntity<ProblemDetail> construir(HttpStatusCode status,
                                                     String title,
                                                     String detail,
                                                     HttpServletRequest request,
                                                     Map<String, Object> extra) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setTitle(title);
        problem.setInstance(URI.create(request.getRequestURI()));
        if (extra != null) {
            extra.forEach(problem::setProperty);
        }
        return ResponseEntity.status(status)
                .contentType(org.springframework.http.MediaType.APPLICATION_PROBLEM_JSON)
                .body(problem);
    }
}
