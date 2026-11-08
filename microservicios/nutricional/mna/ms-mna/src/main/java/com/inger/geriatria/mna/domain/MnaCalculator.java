package com.inger.geriatria.mna.domain;

import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;
import com.inger.geriatria.mna.dto.request.TestRequestDTO;
import com.inger.geriatria.mna.dto.response.PreviewResponseDTO;
import com.inger.geriatria.mna.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class MnaCalculator {

    public PreviewResponseDTO calcular(TestRequestDTO request) {
        return calcular(
                request.respuestas(),
                request.tipoF(),
                request.pesoKg(),
                request.tallaM(),
                request.circunferenciaPantorrillaCm(),
                request.observaciones());
    }

    public PreviewResponseDTO calcular(
            List<RespuestaItemDTO> respuestas,
            String tipoF,
            Double pesoKg,
            Double tallaM,
            Double circunferenciaPantorrillaCm,
            String observaciones) {
        Map<String, Integer> map = new HashMap<>();
        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                if (r != null && r.seccion() != null && r.valor() != null) {
                    map.put(r.seccion().toUpperCase(), r.valor());
                }
            }
        }

        int puntajeA = map.getOrDefault("ITEM_A", 0);
        int puntajeB = map.getOrDefault("ITEM_B", 0);
        int puntajeC = map.getOrDefault("ITEM_C", 0);
        int puntajeD = map.getOrDefault("ITEM_D", 0);
        int puntajeE = map.getOrDefault("ITEM_E", 0);

        boolean esF2 = "F2_PANTORRILLA".equalsIgnoreCase(tipoF) || map.containsKey("ITEM_F2");
        String resolvedTipoF = esF2 ? "F2_PANTORRILLA" : "F1_IMC";

        int puntajeF = 0;
        Double imcCalculado = null;

        if (esF2) {
            if (circunferenciaPantorrillaCm != null) {
                puntajeF = (circunferenciaPantorrillaCm >= 31.0) ? 3 : 0;
            } else if (map.containsKey("ITEM_F2")) {
                puntajeF = map.get("ITEM_F2");
            } else if (map.containsKey("ITEM_F")) {
                puntajeF = map.get("ITEM_F");
            }
        } else {
            Double tallaNormalizada = tallaM;
            if (tallaNormalizada != null && tallaNormalizada > 3.0) {
                tallaNormalizada = tallaNormalizada / 100.0;
            }
            if (pesoKg != null && tallaNormalizada != null && tallaNormalizada > 0) {
                double imcRaw = pesoKg / (tallaNormalizada * tallaNormalizada);
                imcCalculado = BigDecimal.valueOf(imcRaw).setScale(2, RoundingMode.HALF_UP).doubleValue();
                if (imcCalculado < 19.0) {
                    puntajeF = 0;
                } else if (imcCalculado < 21.0) {
                    puntajeF = 1;
                } else if (imcCalculado < 23.0) {
                    puntajeF = 2;
                } else {
                    puntajeF = 3;
                }
            } else if (map.containsKey("ITEM_F1")) {
                puntajeF = map.get("ITEM_F1");
            } else if (map.containsKey("ITEM_F")) {
                puntajeF = map.get("ITEM_F");
            }
        }

        // Clamp puntajeF to 0..3
        puntajeF = Math.max(0, Math.min(3, puntajeF));

        int puntuacionTotal = puntajeA + puntajeB + puntajeC + puntajeD + puntajeE + puntajeF;
        puntuacionTotal = Math.max(0, Math.min(14, puntuacionTotal));

        String categoria;
        String interpretacion;
        String descripcion;

        if (puntuacionTotal >= 12) {
            categoria = "NORMAL";
            interpretacion = "Estado nutricional normal (12-14 puntos)";
            descripcion = "La persona evaluada presenta un estado nutricional adecuado. No requiere intervención nutricional adicional. Se recomienda reevaluación anual o si ocurren cambios clínicos significativos.";
        } else if (puntuacionTotal >= 8) {
            categoria = "RIESGO_DESNUTRICION";
            interpretacion = "Riesgo de desnutrición (8-11 puntos)";
            descripcion = "Se identifica riesgo de desnutrición. Se recomienda realizar una valoración nutricional integral exhaustiva, seguimiento estrecho del peso corporal y análisis de factores dietéticos, psicosociales o comorbilidades asociadas.";
        } else {
            categoria = "DESNUTRICION";
            interpretacion = "Desnutrición (0-7 puntos)";
            descripcion = "Puntuación indicativa de desnutrición establecida. Requiere intervención nutricional prioritaria, valoración médica geriátrica integral, soporte calórico-proteico y plan de cuidados multidisciplinario.";
        }

        ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                puntajeA,
                puntajeB,
                puntajeC,
                puntajeD,
                puntajeE,
                resolvedTipoF,
                puntajeF,
                pesoKg,
                tallaM,
                imcCalculado,
                circunferenciaPantorrillaCm,
                puntuacionTotal,
                categoria,
                observaciones != null ? observaciones : "");

        return new PreviewResponseDTO(resultado, interpretacion, descripcion);
    }
}
