package com.inger.geriatria.oars.domain;

import com.inger.geriatria.oars.dto.request.RespuestaItemDTO;
import com.inger.geriatria.oars.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class OarsValidator {

    public void validarPayload(TestRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("El cuerpo de la solicitud no puede ser nulo");
        }
        if (request.idPaciente() == null || request.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El idPaciente es obligatorio");
        }
        if (request.fechaCreacion() == null) {
            throw new IllegalArgumentException("La fechaCreacion es obligatoria");
        }
        if (request.respuestas() == null || request.respuestas().isEmpty()) {
            throw new IllegalArgumentException("El listado de respuestas de la escala OARS es obligatorio");
        }

        Set<String> seccionesVistas = new HashSet<>();
        for (RespuestaItemDTO r : request.respuestas()) {
            if (r.seccion() == null || r.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("Cada respuesta debe contener un identificador de sección válido");
            }
            if (r.valor() == null || r.valor() < 0) {
                throw new IllegalArgumentException("El valor de la respuesta no puede ser nulo ni negativo");
            }

            OarsItemEnum item = OarsItemEnum.fromCodigo(r.seccion())
                    .orElseThrow(() -> new IllegalArgumentException("Código de sección OARS no reconocido: " + r.seccion()));

            if (r.valor() > item.getValorMaximo()) {
                throw new IllegalArgumentException(String.format(
                        "El valor %d excede el máximo permitido (%d) para la pregunta %s",
                        r.valor(), item.getValorMaximo(), item.getCodigo()
                ));
            }

            seccionesVistas.add(item.name());
        }

        // P13 es clave para la escala OARS
        if (!seccionesVistas.contains(OarsItemEnum.CONVIVENCIA_APOYO.name())) {
            throw new IllegalArgumentException("La pregunta 13 (CONVIVENCIA_APOYO) es obligatoria para la escala OARS");
        }
    }
}

