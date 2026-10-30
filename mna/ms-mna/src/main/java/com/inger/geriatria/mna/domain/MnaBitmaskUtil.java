package com.inger.geriatria.mna.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.mna.dto.request.RespuestaItemDTO;

import java.util.*;

public final class MnaBitmaskUtil {

    private MnaBitmaskUtil() {}

    /**
     * Codifica las respuestas de los ítems de MNA-SF en un número entero de 64 bits.
     * Cada ítem reserva 3 bits para almacenar su puntuación (0 a 7):
     * - ITEM_A: bits 0..2
     * - ITEM_B: bits 3..5
     * - ITEM_C: bits 6..8
     * - ITEM_D: bits 9..11
     * - ITEM_E: bits 12..14
     * - ITEM_F (F1 o F2): bits 15..17
     * - TIPO_F: bit 18 (0 = F1_IMC, 1 = F2_PANTORRILLA)
     */
    public static long toBitmask(List<RespuestaItemDTO> respuestas, String tipoF) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }

        long mask = 0L;
        Map<String, Integer> map = new HashMap<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r != null && r.seccion() != null && r.valor() != null) {
                map.put(r.seccion().toUpperCase(), r.valor());
            }
        }

        mask |= ((long) (map.getOrDefault("ITEM_A", 0) & 0x7));
        mask |= (((long) (map.getOrDefault("ITEM_B", 0) & 0x7)) << 3);
        mask |= (((long) (map.getOrDefault("ITEM_C", 0) & 0x7)) << 6);
        mask |= (((long) (map.getOrDefault("ITEM_D", 0) & 0x7)) << 9);
        mask |= (((long) (map.getOrDefault("ITEM_E", 0) & 0x7)) << 12);

        boolean esF2 = "F2_PANTORRILLA".equalsIgnoreCase(tipoF) || map.containsKey("ITEM_F2");
        int puntajeF = esF2 ? map.getOrDefault("ITEM_F2", 0) : map.getOrDefault("ITEM_F1", 0);
        mask |= (((long) (puntajeF & 0x7)) << 15);

        if (esF2) {
            mask |= (1L << 18);
        }

        return mask;
    }

    /**
     * Reconstruye las respuestas de la evaluación a partir de la máscara de bits y notas opcionales.
     */
    public static List<RespuestaItemDTO> fromBitmask(long mask, Map<String, String> notas) {
        List<RespuestaItemDTO> lista = new ArrayList<>();

        int scoreA = (int) (mask & 0x7);
        int scoreB = (int) ((mask >> 3) & 0x7);
        int scoreC = (int) ((mask >> 6) & 0x7);
        int scoreD = (int) ((mask >> 9) & 0x7);
        int scoreE = (int) ((mask >> 12) & 0x7);
        int scoreF = (int) ((mask >> 15) & 0x7);
        boolean esF2 = ((mask >> 18) & 0x1) == 1L;

        lista.add(new RespuestaItemDTO("ITEM_A", scoreA, notas != null ? notas.get("ITEM_A") : null));
        lista.add(new RespuestaItemDTO("ITEM_B", scoreB, notas != null ? notas.get("ITEM_B") : null));
        lista.add(new RespuestaItemDTO("ITEM_C", scoreC, notas != null ? notas.get("ITEM_C") : null));
        lista.add(new RespuestaItemDTO("ITEM_D", scoreD, notas != null ? notas.get("ITEM_D") : null));
        lista.add(new RespuestaItemDTO("ITEM_E", scoreE, notas != null ? notas.get("ITEM_E") : null));

        if (esF2) {
            lista.add(new RespuestaItemDTO("ITEM_F2", scoreF, notas != null ? notas.get("ITEM_F2") : null));
        } else {
            lista.add(new RespuestaItemDTO("ITEM_F1", scoreF, notas != null ? notas.get("ITEM_F1") : null));
        }

        return lista;
    }

    /**
     * Extrae un mapa JSON compacto con solo las preguntas que contienen notas clínicas no vacías.
     */
    public static String extraerNotasJson(List<RespuestaItemDTO> respuestas, ObjectMapper mapper) {
        if (respuestas == null || respuestas.isEmpty()) {
            return null;
        }
        Map<String, String> notasMap = new LinkedHashMap<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r != null && r.seccion() != null && r.nota() != null && !r.nota().trim().isEmpty()) {
                notasMap.put(r.seccion(), r.nota().trim());
            }
        }
        if (notasMap.isEmpty()) {
            return null;
        }
        try {
            return mapper.writeValueAsString(notasMap);
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * Parsea el JSON de notas de respuestas a un mapa en memoria.
     */
    public static Map<String, String> parsearNotasJson(String json, ObjectMapper mapper) {
        if (json == null || json.isBlank()) {
            return Collections.emptyMap();
        }
        try {
            return mapper.readValue(json, new TypeReference<Map<String, String>>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }
}

