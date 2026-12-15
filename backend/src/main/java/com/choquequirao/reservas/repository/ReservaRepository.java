package com.choquequirao.reservas.repository;

import com.choquequirao.reservas.domain.entity.Reserva;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ReservaRepository extends JpaRepository<Reserva, Long>, JpaSpecificationExecutor<Reserva> {

    @Override
    @EntityGraph(attributePaths = {"habitacion", "huesped"})
    List<Reserva> findAll(Sort sort);

    @Override
    @EntityGraph(attributePaths = {"habitacion", "huesped"})
    List<Reserva> findAll(org.springframework.data.jpa.domain.Specification<Reserva> spec, Sort sort);

    @Override
    @EntityGraph(attributePaths = {"habitacion", "huesped"})
    Optional<Reserva> findById(Long id);

    /**
     * Bloquea la reserva y sus relaciones para que dos check-in/check-out concurrentes
     * no puedan aplicarse dos veces.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select r from Reserva r
            join fetch r.habitacion
            join fetch r.huesped
            where r.id = :id
            """)
    Optional<Reserva> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            select r from Reserva r
            join fetch r.habitacion h
            join fetch r.huesped g
            where r.estado <> :cancelada
              and r.fechaInicio <= :hasta
              and r.fechaFin >= :desde
            order by h.numero asc, r.fechaInicio asc
            """)
    List<Reserva> findParaCalendario(
            @Param("desde") LocalDate desde,
            @Param("hasta") LocalDate hasta,
            @Param("cancelada") EstadoReserva cancelada);

    @Query("""
            select r from Reserva r
            join fetch r.habitacion h
            join fetch r.huesped g
            where r.estado in :estados
              and r.fechaInicio < :fechaFin
              and r.fechaFin > :fechaInicio
            order by r.fechaInicio asc, h.numero asc
            """)
    List<Reserva> findParaReporte(
            @Param("fechaInicio") LocalDate fechaInicio,
            @Param("fechaFin") LocalDate fechaFin,
            @Param("estados") Collection<EstadoReserva> estados);

    boolean existsByHabitacionId(Long habitacionId);

    boolean existsByHuespedId(Long huespedId);
}
