package com.inger.geriatria.frail.domain;

import com.inger.geriatria.frail.dto.request.RespuestaItemDTO;
import com.inger.geriatria.frail.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class FrailValidator {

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
            throw new IllegalArgumentException("La lista de respuestas de la escala FRAIL es obligatoria");
        }

        if (request.respuestas().size() != 5) {
            throw new IllegalArgumentException(
                    String.format("La escala FRAIL requiere exactamente 5 criterios evaluados (se recibieron %d)",
                            request.respuestas().size())
            );
        }

        Set<FrailCriterioEnum> criteriosEncontrados = new HashSet<>();

        for (RespuestaItemDTO r : request.respuestas()) {
            if (r.seccion() == null || r.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("El identificador del criterio o sección no puede estar vacío");
            }

            FrailCriterioEnum criterio = FrailCriterioEnum.fromCodigo(r.seccion())
                    .orElseThrow(() -> new IllegalArgumentException("Criterio de FRAIL no reconocido: " + r.seccion()));

            if (!criteriosEncontrados.add(criterio)) {
                throw new IllegalArgumentException("Criterio duplicado en la solicitud: " + r.seccion());
            }

            if (r.valor() == null) {
                throw new IllegalArgumentException("El valor para el criterio '" + criterio.name() + "' no puede ser nulo");
            }

            validarRangoValor(criterio, r.valor());
        }

        if (criteriosEncontrados.size() != FrailCriterioEnum.values().length) {
            throw new IllegalArgumentException("Faltan criterios obligatorios para completar la evaluación de la escala FRAIL");
        }
    }

    private void validarRangoValor(FrailCriterioEnum criterio, int valor) {
        switch (criterio) {
            case FATIGA -> {
                if (valor < 0 || valor > 5) {
                    throw new IllegalArgumentException(
                            String.format("El valor para el criterio '%s' debe estar entre 0 y 5 (recibido: %d)",
                                    criterio.name(), valor)
                    );
                }
            }
            case RESISTENCIA, AEROBICA, PERDIDA_PESO -> {
                if (valor != 0 && valor != 1) {
                    throw new IllegalArgumentException(
                            String.format("El valor para el criterio '%s' debe ser dicotómico (0 o 1, recibido: %d)",
                                    criterio.name(), valor)
                    );
                }
            }
            case ENFERMEDADES -> {
                if (valor < 0 || valor > 11) {
                    throw new IllegalArgumentException(
                            String.format("El valor para el criterio '%s' debe estar entre 0 y 11 (recibido: %d)",
                                    criterio.name(), valor)
                    );
                }
            }
        }
    }
}

