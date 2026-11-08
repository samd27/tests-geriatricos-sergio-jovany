package com.inger.geriatria.cesd7.domain;

import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;
import com.inger.geriatria.cesd7.dto.response.PreviewResponseDTO;
import com.inger.geriatria.cesd7.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class Cesd7Calculator {

    public static final int UMBRAL_SINTOMAS_DEPRESIVOS = 5;
    public static final int PUNTUACION_MAXIMA = 21;

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, String observaciones) {
        int puntuacionTotal = 0;
        Map<String, Integer> puntajesPorItem = new LinkedHashMap<>();

        Map<Cesd7ItemEnum, Integer> mapaRespuestas = new LinkedHashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                Cesd7ItemEnum.fromCodigo(r.seccion()).ifPresent(item ->
                        mapaRespuestas.put(item, r.valor())
                );
            }
        }

        for (Cesd7ItemEnum item : Cesd7ItemEnum.values()) {
            int valorOriginal = mapaRespuestas.getOrDefault(item, 0);
            int puntosCalculados;

            if (item.isInvertido()) {
                // Reactivo 6: ¿Disfrutó de la vida?
                // 0 (Rara vez/nunca) -> 3 pts
                // 1 (Pocas veces) -> 2 pts
                // 2 (Considerable) -> 1 pt
                // 3 (Todo el tiempo) -> 0 pts
                puntosCalculados = 3 - Math.max(0, Math.min(3, valorOriginal));
            } else {
                // Reactivos directos 1, 2, 3, 4, 5, 7:
                // 0 -> 0 pts, 1 -> 1 pt, 2 -> 2 pts, 3 -> 3 pts
                puntosCalculados = Math.max(0, Math.min(3, valorOriginal));
            }

            puntuacionTotal += puntosCalculados;
            puntajesPorItem.put(item.name(), puntosCalculados);
        }

        String categoriaDepresion = (puntuacionTotal >= UMBRAL_SINTOMAS_DEPRESIVOS)
                ? "SINTOMAS_DEPRESIVOS"
                : "NORMAL";

        String interpretacion = (puntuacionTotal >= UMBRAL_SINTOMAS_DEPRESIVOS)
                ? String.format("Presencia de síntomas depresivos significativos (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA)
                : String.format("Sin presencia de síntomas depresivos significativos (%d/%d puntos)", puntuacionTotal, PUNTUACION_MAXIMA);

        String descripcion = (puntuacionTotal >= UMBRAL_SINTOMAS_DEPRESIVOS)
                ? "Puntaje de 5 o más puntos conforme a la Guía de Instrumentos de Evaluación Geriátrica Integral (INGER). Se sugiere valoración integral por geriatría o salud mental para determinar etiología y plan terapéutico."
                : "Puntaje menor a 5 puntos conforme a la Guía del INGER. Estado afectivo normal durante la última semana; continuar con actividades habituales y fomento del bienestar emocional.";

        ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                puntuacionTotal,
                categoriaDepresion,
                puntajesPorItem,
                observaciones
        );

        return new PreviewResponseDTO(resultado, interpretacion, descripcion);
    }
}

