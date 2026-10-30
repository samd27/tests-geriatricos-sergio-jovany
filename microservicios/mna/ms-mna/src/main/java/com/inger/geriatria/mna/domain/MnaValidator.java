package com.inger.geriatria.mna.domain;

import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;
import com.inger.geriatria.mna.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.stream.Collectors;

@Component
public class MnaValidator {

    public void validar(TestRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("La solicitud de test no puede ser nula");
        }

        if (request.idPaciente() == null || request.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El identificador del paciente (idPaciente) es obligatorio");
        }

        if (request.fechaCreacion() == null) {
            throw new IllegalArgumentException("La fecha de creacion es obligatoria");
        }

        if (request.respuestas() == null || request.respuestas().isEmpty()) {
            throw new IllegalArgumentException("La lista de respuestas no puede estar vacia");
        }

        Map<String, Integer> map = request.respuestas().stream()
                .filter(r -> r != null && r.seccion() != null && r.valor() != null)
                .collect(Collectors.toMap(
                        r -> r.seccion().toUpperCase(),
                        RespuestaItemDTO::valor,
                        (existente, reemplazo) -> existente));

        // Validar ítem A
        if (map.containsKey("ITEM_A")) {
            int v = map.get("ITEM_A");
            if (v < 0 || v > 2) {
                throw new IllegalArgumentException("El valor para ITEM_A debe estar entre 0 y 2");
            }
        }

        // Validar ítem B
        if (map.containsKey("ITEM_B")) {
            int v = map.get("ITEM_B");
            if (v < 0 || v > 3) {
                throw new IllegalArgumentException("El valor para ITEM_B debe estar entre 0 y 3");
            }
        }

        // Validar ítem C
        if (map.containsKey("ITEM_C")) {
            int v = map.get("ITEM_C");
            if (v < 0 || v > 2) {
                throw new IllegalArgumentException("El valor para ITEM_C debe estar entre 0 y 2");
            }
        }

        // Validar ítem D
        if (map.containsKey("ITEM_D")) {
            int v = map.get("ITEM_D");
            if (v != 0 && v != 2 && v != 1) {
                throw new IllegalArgumentException("El valor para ITEM_D debe ser 0 o 2");
            }
        }

        // Validar ítem E
        if (map.containsKey("ITEM_E")) {
            int v = map.get("ITEM_E");
            if (v < 0 || v > 2) {
                throw new IllegalArgumentException("El valor para ITEM_E debe estar entre 0 y 2");
            }
        }

        // Validar parámetros antropométricos si se proporcionan
        if (request.pesoKg() != null && (request.pesoKg() <= 10.0 || request.pesoKg() >= 350.0)) {
            throw new IllegalArgumentException("El peso en kg debe ser un valor clinico valido (entre 10 y 350 kg)");
        }

        Double tallaNormalizada = request.tallaM();
        if (tallaNormalizada != null && tallaNormalizada > 3.0) {
            tallaNormalizada = tallaNormalizada / 100.0;
        }

        if (tallaNormalizada != null && (tallaNormalizada <= 0.4 || tallaNormalizada >= 2.5)) {
            throw new IllegalArgumentException(
                    "La talla debe ser un valor clinico valido (entre 0.4 y 2.5 m o entre 40 y 250 cm)");
        }

        if (request.circunferenciaPantorrillaCm() != null &&
                (request.circunferenciaPantorrillaCm() <= 10.0 || request.circunferenciaPantorrillaCm() >= 80.0)) {
            throw new IllegalArgumentException("La circunferencia de pantorrilla debe estar entre 10 y 80 cm");
        }

        boolean esF2 = "F2_PANTORRILLA".equalsIgnoreCase(request.tipoF()) || map.containsKey("ITEM_F2");
        if (esF2) {
            if (map.containsKey("ITEM_F2")) {
                int v = map.get("ITEM_F2");
                if (v != 0 && v != 3) {
                    throw new IllegalArgumentException(
                            "El valor para ITEM_F2 (pantorrilla) debe ser 0 (<31cm) o 3 (>=31cm)");
                }
            } else if (request.circunferenciaPantorrillaCm() == null) {
                throw new IllegalArgumentException(
                        "Para la evaluacion F2 de pantorrilla se requiere la circunferencia de pantorrilla en cm o la respuesta directa ITEM_F2");
            }
        } else {
            if (map.containsKey("ITEM_F1")) {
                int v = map.get("ITEM_F1");
                if (v < 0 || v > 3) {
                    throw new IllegalArgumentException("El valor para ITEM_F1 (IMC) debe estar entre 0 y 3");
                }
            } else if (request.pesoKg() == null || request.tallaM() == null) {
                if (!map.containsKey("ITEM_F")) {
                    throw new IllegalArgumentException(
                            "Para la evaluacion F1 de IMC se requiere peso y talla, o la respuesta directa ITEM_F1");
                }
            }
        }
    }
}
