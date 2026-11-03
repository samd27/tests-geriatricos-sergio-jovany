package com.inger.geriatria.gds15.domain;

import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;
import com.inger.geriatria.gds15.dto.request.TestRequestDTO;
import com.inger.geriatria.gds15.dto.response.PreviewResponseDTO;
import com.inger.geriatria.gds15.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Component
public class Gds15Calculator {

    public PreviewResponseDTO calcular(TestRequestDTO request) {
        return calcular(request.respuestas(), request.observaciones());
    }

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, String observaciones) {
        Map<String, Integer> puntajesPorItem = new LinkedHashMap<>();
        int sumaPuntos = 0;

        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                if (r != null && r.seccion() != null && r.valor() != null) {
                    Optional<Gds15ItemEnum> itemOpt = Gds15ItemEnum.buscarPorCodigo(r.seccion());
                    if (itemOpt.isPresent()) {
                        Gds15ItemEnum item = itemOpt.get();
                        boolean respondioSi = (r.valor() == 1);
                        int puntos = item.calcularPuntos(respondioSi);
                        puntajesPorItem.put(item.name(), puntos);
                        sumaPuntos += puntos;
                    }
                }
            }
        }

        int puntuacionTotal = Math.max(0, Math.min(15, sumaPuntos));

        String categoria;
        String interpretacion;
        String descripcion;

        if (puntuacionTotal <= 4) {
            categoria = "NORMAL";
            interpretacion = String.format("Estado afectivo normal (%d/15 puntos)", puntuacionTotal);
            descripcion = "Sin presencia de síntomas depresivos significativos durante la última semana según la Guía Oficial de Instrumentos del INGER. Se sugiere mantener estimulación cognitiva, redes de apoyo social y valoración periódica.";
        } else {
            categoria = "SINTOMAS_DEPRESIVOS";
            String subestrato = (puntuacionTotal <= 8)
                    ? "sugerente de depresión leve"
                    : (puntuacionTotal <= 11)
                    ? "sugerente de depresión moderada"
                    : "sugerente de depresión severa";
            interpretacion = String.format("Presencia de síntomas depresivos (%d/15 puntos)", puntuacionTotal);
            descripcion = String.format(
                    "Puntaje de %d puntos (≥5 puntos), indicativo de presencia de síntomas depresivos (%s). " +
                    "Conforme a las pautas de evaluación afectiva del INGER, se recomienda una valoración clínica integral por geriatría o salud mental, " +
                    "revisión de comorbilidades y polifarmacia, y establecimiento de un plan de manejo multidimensional.",
                    puntuacionTotal, subestrato
            );
        }

        ResultadoDetalleDTO detalle = new ResultadoDetalleDTO(
                puntuacionTotal,
                categoria,
                puntajesPorItem,
                observaciones
        );

        return new PreviewResponseDTO(detalle, interpretacion, descripcion);
    }
}

