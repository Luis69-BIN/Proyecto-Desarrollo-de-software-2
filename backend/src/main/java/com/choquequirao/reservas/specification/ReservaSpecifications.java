package com.choquequirao.reservas.specification;

import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import org.springframework.data.jpa.domain.Specification;

import jakarta.persistence.criteria.Predicate;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Especificaciones JPA (Criteria API) para reservas. Concentran las reglas de
 * consulta de RN01 y los filtros del listado.
 */
public final class ReservaSpecifications {

    private ReservaSpecifications() {
    }

    /**
     * RN01 — solapamiento de intervalos semiabiertos [inicio, fin).
     *
     * <p>Una reserva existente bloquea el rango solicitado cuando
     * {@code existente.fechaInicio < nuevaFechaFin AND existente.fechaFin > nuevaFechaInicio}
     * y su estado está dentro de los estados que bloquean disponibilidad.</p>
     *
     * @param excluirId id de la reserva que se edita ({@code -1} al crear)
     */
    public static Specification<Reserva> solapamiento(Long habitacionId,
                                                      LocalDate fechaInicio,
                                                      LocalDate fechaFin,
                                                      long excluirId) {
        return (root, query, cb) -> cb.and(
                cb.equal(root.get("habitacion").get("id"), habitacionId),
                root.get("estado").in(EstadoReserva.ACTIVOS),
                cb.notEqual(root.get("id"), excluirId),
                cb.lessThan(root.get("fechaInicio"), fechaFin),
                cb.greaterThan(root.get("fechaFin"), fechaInicio));
    }

    /**
     * Filtros opcionales del listado de reservas. Un rango [desde, hasta] devuelve
     * las reservas que se cruzan con él.
     */
    public static Specification<Reserva> conFiltros(EstadoReserva estado,
                                                    Long habitacionId,
                                                    LocalDate desde,
                                                    LocalDate hasta) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (estado != null) {
                predicates.add(cb.equal(root.get("estado"), estado));
            }
            if (habitacionId != null) {
                predicates.add(cb.equal(root.get("habitacion").get("id"), habitacionId));
            }
            if (desde != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("fechaFin"), desde));
            }
            if (hasta != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("fechaInicio"), hasta));
            }
            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }
}
