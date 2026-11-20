package com.inger.geriatria.carg.domain;

import com.inger.geriatria.carg.dto.CargRequestDTO;
import com.inger.geriatria.carg.dto.RespuestaItemDTO;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class CargValidator {

    public void validar(CargRequestDTO dto) {
        if (dto == null) {
            throw new IllegalArgumentException("El cuerpo de la solicitud no puede ser nulo");
        }
        if (dto.idPaciente() == null || dto.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador del paciente (idPaciente) es obligatorio");
        }
        if (dto.respuestas() == null || dto.respuestas().isEmpty()) {
            throw new IllegalArgumentException("Debe proporcionar las respuestas de la evaluación CARG");
        }

        // Sanitización contra inyección de script o payload gigante
        if (dto.idPaciente().length() > 64) {
            throw new IllegalArgumentException("El idPaciente excede la longitud máxima permitida de 64 caracteres");
        }
        if (dto.idGeriatra() != null && dto.idGeriatra().length() > 64) {
            throw new IllegalArgumentException("El idGeriatra excede la longitud máxima permitida de 64 caracteres");
        }
        if (dto.observaciones() != null && dto.observaciones().length() > 2000) {
            throw new IllegalArgumentException("Las observaciones no pueden exceder los 2000 caracteres");
        }

        List<RespuestaItemDTO> respuestas = dto.respuestas();
        if (respuestas.size() > 100) {
            throw new IllegalArgumentException("Número excesivo de respuestas en la evaluación (máximo 100 reactivos)");
        }

        for (RespuestaItemDTO item : respuestas) {
            if (item.seccion() == null || item.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("La clave de sección/reactivo no puede ser vacía");
            }
            if (item.seccion().length() > 32) {
                throw new IllegalArgumentException("Clave de reactivo excede la longitud máxima: " + item.seccion());
            }
            if (item.valor() == null) {
                throw new IllegalArgumentException("El valor del reactivo " + item.seccion() + " no puede ser nulo");
            }
            if (item.nota() != null && item.nota().length() > 255) {
                throw new IllegalArgumentException("La nota para el reactivo " + item.seccion() + " no puede exceder 255 caracteres");
            }
        }
    }
}
