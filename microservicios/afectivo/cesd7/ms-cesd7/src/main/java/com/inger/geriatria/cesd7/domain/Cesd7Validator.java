package com.inger.geriatria.cesd7.domain;

import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;
import com.inger.geriatria.cesd7.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Component
public class Cesd7Validator {

    public static final int TOTAL_ITEMS_REQUERIDOS = 7;

    public void validarPayload(TestRequestDTO payload) {
        if (payload == null) {
            throw new IllegalArgumentException("El cuerpo de la solicitud no puede estar vacio");
        }

        if (payload.idPaciente() == null || payload.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador del paciente (idPaciente) es obligatorio");
        }

        if (payload.fechaCreacion() == null) {
            throw new IllegalArgumentException("La fecha de evaluacion es obligatoria");
        }

        if (payload.observaciones() != null && payload.observaciones().length() > 255) {
            throw new IllegalArgumentException("Las observaciones no pueden exceder 255 caracteres");
        }

        validarRespuestas(payload.respuestas());
    }

    public void validarRespuestas(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            throw new IllegalArgumentException("La lista de respuestas no puede estar vacia");
        }

        if (respuestas.size() != TOTAL_ITEMS_REQUERIDOS) {
            throw new IllegalArgumentException(String.format(
                    "La Escala CESD-7 requiere exactamente %d reactivos respondidos; se recibieron %d",
                    TOTAL_ITEMS_REQUERIDOS, respuestas.size()
            ));
        }

        Set<Cesd7ItemEnum> itemsVistos = new HashSet<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r.seccion() == null || r.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("El identificador de cada reactivo es obligatorio");
            }

            Cesd7ItemEnum item = Cesd7ItemEnum.fromCodigo(r.seccion())
                    .orElseThrow(() -> new IllegalArgumentException("Reactivo no reconocido para CESD-7: " + r.seccion()));

            if (!itemsVistos.add(item)) {
                throw new IllegalArgumentException("Reactivo duplicado en la solicitud: " + r.seccion());
            }

            if (r.valor() < 0 || r.valor() > 3) {
                throw new IllegalArgumentException(String.format(
                        "El valor para %s (%d) es invalido: debe encontrarse entre 0 (Rara vez) y 3 (Todo el tiempo)",
                        r.seccion(), r.valor()
                ));
            }

            if (r.nota() != null && r.nota().length() > 255) {
                throw new IllegalArgumentException("La nota clinica para " + r.seccion() + " no puede exceder 255 caracteres");
            }
        }
    }
}

