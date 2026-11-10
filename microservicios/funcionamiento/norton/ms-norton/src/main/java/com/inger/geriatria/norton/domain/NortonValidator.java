package com.inger.geriatria.norton.domain;

import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import com.inger.geriatria.norton.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class NortonValidator {

    public void validarPayload(TestRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("La solicitud no puede ser nula");
        }

        if (request.idPaciente() == null || request.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El idPaciente es obligatorio");
        }

        if (request.fechaCreacion() == null) {
            throw new IllegalArgumentException("La fecha de creación es obligatoria");
        }

        if (request.respuestas() == null || request.respuestas().isEmpty()) {
            throw new IllegalArgumentException("La lista de respuestas de la escala de Norton es obligatoria");
        }

        if (request.respuestas().size() != 5) {
            throw new IllegalArgumentException(
                    String.format("La escala de Norton requiere exactamente 5 criterios evaluados (se recibieron %d)",
                            request.respuestas().size())
            );
        }

        Set<NortonCriterioEnum> criteriosEncontrados = new HashSet<>();

        for (RespuestaItemDTO r : request.respuestas()) {
            if (r.seccion() == null || r.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("El identificador del criterio o sección no puede estar vacío");
            }

            NortonCriterioEnum criterio = NortonCriterioEnum.fromCodigo(r.seccion())
                    .orElseThrow(() -> new IllegalArgumentException("Criterio de Norton no reconocido: " + r.seccion()));

            if (!criteriosEncontrados.add(criterio)) {
                throw new IllegalArgumentException("Criterio duplicado en la solicitud: " + r.seccion());
            }

            if (r.valor() < 1 || r.valor() > 4) {
                throw new IllegalArgumentException(
                        String.format("El valor para el criterio '%s' debe estar entre 1 y 4 (recibido: %d)",
                                criterio.name(), r.valor())
                );
            }
        }

        if (criteriosEncontrados.size() != NortonCriterioEnum.values().length) {
            throw new IllegalArgumentException("Faltan criterios obligatorios para completar la evaluación de la escala de Norton");
        }
    }
}

