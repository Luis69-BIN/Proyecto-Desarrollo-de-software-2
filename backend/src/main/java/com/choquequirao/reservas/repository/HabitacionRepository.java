package com.choquequirao.reservas.repository;

import com.choquequirao.reservas.domain.entity.Habitacion;
import com.choquequirao.reservas.domain.enums.EstadoHabitacion;
import com.choquequirao.reservas.domain.enums.EstadoReserva;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface HabitacionRepository extends JpaRepository<Habitacion, Long> {

    boolean existsByNumeroIgnoreCase(String numero);

    boolean existsByNumeroIgnoreCaseAndIdNot(String numero, Long id);

    Optional<Habitacion> findByNumeroIgnoreCase(String numero);

    List<Habitacion> findAllByOrderByNumeroAsc();

    List<Habitacion> findByEstadoOrderByNumeroAsc(EstadoHabitacion estado);

    /**
     * Bloqueo pesimista de la fila de la habitación. Se usa al crear/editar una reserva
     * para serializar dos peticiones concurrentes sobre la misma habitación (RN01).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select h from Habitacion h where h.id = :id")
    Optional<Habitacion> findByIdForUpdate(@Param("id") Long id);

    /**
     * Habitaciones que no están en mantenimiento y no tienen ninguna reserva activa
     * que se cruce con el rango solicitado. Se usa para sugerir alternativas ante un 409.
     */
    @Query("""
            select h from Habitacion h
            where h.estado <> :estadoMantenimiento
              and not exists (
                  select r.id from Reserva r
                  where r.habitacion = h
                    and r.estado in :estados
                    and r.fechaInicio < :fechaFin
                    and r.fechaFin > :fechaInicio
              )
            order by h.numero asc
            """)
    List<Habitacion> findDisponiblesEnRango(
            @Param("fechaInicio") LocalDate fechaInicio,
            @Param("fechaFin") LocalDate fechaFin,
            @Param("estados") Collection<EstadoReserva> estados,
            @Param("estadoMantenimiento") EstadoHabitacion estadoMantenimiento);
}
