package com.inger.geriatria.barreras.domain;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class BarrerasValidator {

    public void validar(TestRequestDTO request) {
        if (request == null || request.respuestas() == null || request.respuestas().isEmpty()) {
            throw new IllegalArgumentException("El formulario de respuestas no puede estar vacio");
        }

        Set<String> seccionesVistas = new HashSet<>();
        Map<String, Integer> mapaRespuestas = request.respuestas().stream()
                .collect(Collectors.toMap(
                        RespuestaItemDTO::seccion,
                        RespuestaItemDTO::valor,
                        (existing, replacement) -> {
                            throw new IllegalArgumentException("Seccion duplicada en respuestas: " + existing);
                        }
                ));

        for (RespuestaItemDTO item : request.respuestas()) {
            try {
                SeccionEnum.valueOf(item.seccion());
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Seccion no reconocida en el instrumento EC0964: " + item.seccion());
            }

            if (item.valor() != 0 && item.valor() != 1 && item.valor() != -1) {
                throw new IllegalArgumentException("El valor de la seccion " + item.seccion() + " debe ser 1 (Si), 0 (No) o -1 (No Aplica)");
            }
        }

        // Validación de saltos condicionales del instrumento EC0964:
        // 1. Domicilio: Si DOM_VIVIENDA_IDONEA es No (0), deben contestarse DOM_EQUIPAMIENTO_DISP y DOM_POSIBILIDAD_CAMBIO
        Integer idonea = mapaRespuestas.get("DOM_VIVIENDA_IDONEA");
        if (idonea != null && idonea == 0) {
            if (!mapaRespuestas.containsKey("DOM_EQUIPAMIENTO_DISP") || !mapaRespuestas.containsKey("DOM_POSIBILIDAD_CAMBIO")) {
                throw new IllegalArgumentException("Si la vivienda no es idonea (DOM_VIVIENDA_IDONEA=0), deben responderse las preguntas condicionales DOM_EQUIPAMIENTO_DISP y DOM_POSIBILIDAD_CAMBIO");
            }
        }

        // 2. Dispositivos auxiliares: Si prescrito (AUX_PRESCRIPCION=1) y requiere (AUX_REQUIERE=1), debe responderse AUX_DISPONE
        Integer prescrito = mapaRespuestas.get("AUX_PRESCRIPCION");
        Integer requiere = mapaRespuestas.get("AUX_REQUIERE");
        if (prescrito != null && prescrito == 1 && requiere != null && requiere == 1) {
            if (!mapaRespuestas.containsKey("AUX_DISPONE")) {
                throw new IllegalArgumentException("Si requiere y le han prescrito dispositivos auxiliares, debe responder la pregunta condicional AUX_DISPONE");
            }
        }
    }
}
