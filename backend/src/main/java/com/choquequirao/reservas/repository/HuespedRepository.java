package com.choquequirao.reservas.repository;

import com.choquequirao.reservas.domain.entity.Huesped;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface HuespedRepository extends JpaRepository<Huesped, Long> {

    boolean existsByDni(String dni);

    boolean existsByDniAndIdNot(String dni, Long id);

    Optional<Huesped> findByDni(String dni);

    List<Huesped> findAllByOrderByNombreCompletoAsc();

    @Query("""
            select h from Huesped h
            where lower(h.nombreCompleto) like lower(concat('%', :q, '%'))
               or h.dni like concat('%', :q, '%')
            order by h.nombreCompleto asc
            """)
    List<Huesped> buscar(@Param("q") String q);
}
