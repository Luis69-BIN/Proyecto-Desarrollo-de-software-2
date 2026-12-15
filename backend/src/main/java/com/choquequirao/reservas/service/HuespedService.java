package com.choquequirao.reservas.service;

import com.choquequirao.reservas.domain.entity.Huesped;
import com.choquequirao.reservas.exception.ConflictoException;
import com.choquequirao.reservas.exception.RecursoNoEncontradoException;
import com.choquequirao.reservas.repository.HuespedRepository;
import com.choquequirao.reservas.repository.ReservaRepository;
import com.choquequirao.reservas.dto.huesped.HuespedRequest;
import com.choquequirao.reservas.dto.huesped.HuespedResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class HuespedService {

    private final HuespedRepository huespedRepository;
    private final ReservaRepository reservaRepository;

    public List<HuespedResponse> listar(String q) {
        List<Huesped> huespedes = (q == null || q.isBlank())
                ? huespedRepository.findAllByOrderByNombreCompletoAsc()
                : huespedRepository.buscar(q.trim());
        return huespedes.stream().map(HuespedResponse::from).toList();
    }

    public HuespedResponse obtener(Long id) {
        return HuespedResponse.from(buscar(id));
    }

    @Transactional
    public HuespedResponse crear(HuespedRequest request) {
        String dni = normalizarDni(request.dni());
        if (huespedRepository.existsByDni(dni)) {
            throw new ConflictoException("Ya existe un huésped con el DNI " + dni);
        }

        Huesped huesped = new Huesped();
        aplicar(huesped, request, dni);
        return HuespedResponse.from(huespedRepository.save(huesped));
    }

    @Transactional
    public HuespedResponse actualizar(Long id, HuespedRequest request) {
        Huesped huesped = buscar(id);
        String dni = normalizarDni(request.dni());
        if (huespedRepository.existsByDniAndIdNot(dni, id)) {
            throw new ConflictoException("Ya existe otro huésped con el DNI " + dni);
        }

        aplicar(huesped, request, dni);
        return HuespedResponse.from(huesped);
    }

    @Transactional
    public void eliminar(Long id) {
        Huesped huesped = buscar(id);
        if (reservaRepository.existsByHuespedId(id)) {
            throw new ConflictoException("No se puede eliminar el huésped porque tiene reservas asociadas");
        }
        huespedRepository.delete(huesped);
    }

    private void aplicar(Huesped huesped, HuespedRequest request, String dni) {
        huesped.setNombreCompleto(request.nombreCompleto().trim());
        huesped.setDni(dni);
        huesped.setTelefono(request.telefono().trim());
        huesped.setLugarProcedencia(request.lugarProcedencia().trim());
    }

    private Huesped buscar(Long id) {
        return huespedRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Huésped no encontrado con id " + id));
    }

    private String normalizarDni(String dni) {
        return dni == null ? "" : dni.trim();
    }
}
