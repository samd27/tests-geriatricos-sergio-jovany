package com.inger.geriatria.gds15.domain;

import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;
import com.inger.geriatria.gds15.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

@Component
public class Gds15Validator {

    public void validar(TestRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("La solicitud de evaluación no puede ser nula");
        }

        if (request.idPaciente() == null || request.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador del paciente (idPaciente) es obligatorio");
        }

        if (request.fechaCreacion() == null) {
            throw new IllegalArgumentException("La fecha de evaluación (fechaCreacion) es obligatoria");
        }

        List<RespuestaItemDTO> respuestas = request.respuestas();
        if (respuestas == null || respuestas.isEmpty()) {
            throw new IllegalArgumentException("La lista de respuestas no puede estar vacía");
        }

        if (respuestas.size() < 15) {
            throw new IllegalArgumentException(
                    String.format("La escala GDS-15 requiere 15 ítems respondidos. Se recibieron: %d", respuestas.size())
            );
        }

        Set<Gds15ItemEnum> itemsVistos = new HashSet<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r == null || r.seccion() == null) {
                throw new IllegalArgumentException("Cada respuesta debe contener un identificador de ítem válido");
            }

            Optional<Gds15ItemEnum> itemOpt = Gds15ItemEnum.buscarPorCodigo(r.seccion());
            if (itemOpt.isEmpty()) {
                throw new IllegalArgumentException("Identificador de ítem GDS-15 desconocido: " + r.seccion());
            }

            Gds15ItemEnum item = itemOpt.get();
            if (itemsVistos.contains(item)) {
                throw new IllegalArgumentException("Se detectó un ítem duplicado en las respuestas: " + item.name());
            }
            itemsVistos.add(item);

            if (r.valor() == null) {
                throw new IllegalArgumentException("El valor de la respuesta no puede ser nulo para el ítem " + item.name());
            }

            if (r.valor() != 0 && r.valor() != 1) {
                throw new IllegalArgumentException(
                        String.format("Valor inválido para el ítem %s: %d. Solo se permite 0 (No) o 1 (Sí)", item.name(), r.valor())
                );
            }

            if (r.nota() != null && r.nota().length() > 255) {
                throw new IllegalArgumentException("La nota clínica para " + item.name() + " no puede superar los 255 caracteres");
            }
        }

        if (itemsVistos.size() < 15) {
            throw new IllegalArgumentException("Faltan ítems por contestar en la escala GDS-15");
        }

        if (request.observaciones() != null && request.observaciones().length() > 255) {
            throw new IllegalArgumentException("El campo observaciones generales no puede exceder 255 caracteres");
        }
    }
}

