package com.inger.geriatria.braden.domain;

import com.inger.geriatria.braden.dto.request.RespuestaItemDTO;
import com.inger.geriatria.braden.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class BradenValidator {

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
            throw new IllegalArgumentException("La lista de respuestas de la escala de Braden es obligatoria");
        }

        if (request.respuestas().size() != 6) {
            throw new IllegalArgumentException(
                    String.format("La escala de Braden requiere exactamente 6 criterios evaluados (se recibieron %d)",
                            request.respuestas().size())
            );
        }

        Set<BradenCriterioEnum> criteriosEncontrados = new HashSet<>();

        for (RespuestaItemDTO r : request.respuestas()) {
            if (r.seccion() == null || r.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("El identificador del criterio o sección no puede estar vacío");
            }

            BradenCriterioEnum criterio = BradenCriterioEnum.fromCodigo(r.seccion())
                    .orElseThrow(() -> new IllegalArgumentException("Criterio de Braden no reconocido: " + r.seccion()));

            if (!criteriosEncontrados.add(criterio)) {
                throw new IllegalArgumentException("Criterio duplicado en la solicitud: " + r.seccion());
            }

            int maxValor = (criterio == BradenCriterioEnum.ROCE_PELIGRO_LESIONES) ? 3 : 4;
            if (r.valor() < 1 || r.valor() > maxValor) {
                throw new IllegalArgumentException(
                        String.format("El valor para el criterio '%s' debe estar entre 1 y %d (recibido: %d)",
                                criterio.name(), maxValor, r.valor())
                );
            }
        }

        if (criteriosEncontrados.size() != BradenCriterioEnum.values().length) {
            throw new IllegalArgumentException("Faltan criterios obligatorios para completar la evaluación de la escala de Braden");
        }
    }
}

