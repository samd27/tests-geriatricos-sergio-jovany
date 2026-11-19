package com.inger.geriatria.aafp.domain;

import com.inger.geriatria.aafp.dto.request.AafpRequestDTO;
import org.springframework.stereotype.Component;

@Component
public class AafpValidator {

    public void validar(AafpRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("La solicitud de evaluación no puede ser nula");
        }
        if (request.idPaciente() == null || request.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador del paciente (idPaciente) es obligatorio");
        }
        if (request.idPaciente().trim().length() > 64) {
            throw new IllegalArgumentException("El idPaciente excede la longitud máxima de 64 caracteres");
        }
        if (request.idGeriatra() == null || request.idGeriatra().trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador del evaluador (idGeriatra) es obligatorio");
        }
        if (request.idGeriatra().trim().length() > 32) {
            throw new IllegalArgumentException("El idGeriatra excede la longitud máxima de 32 caracteres");
        }
        if (request.respuestas() == null || request.respuestas().isEmpty()) {
            throw new IllegalArgumentException("Debe incluir el mapa de respuestas a los reactivos");
        }
        if (request.observaciones() != null && request.observaciones().length() > 255) {
            throw new IllegalArgumentException("Las observaciones no pueden exceder 255 caracteres");
        }
    }
}
