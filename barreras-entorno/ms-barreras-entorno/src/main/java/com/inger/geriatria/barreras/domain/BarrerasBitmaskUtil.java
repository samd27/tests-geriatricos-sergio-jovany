package com.inger.geriatria.barreras.domain;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;

import java.util.ArrayList;
import java.util.List;

public final class BarrerasBitmaskUtil {

    private BarrerasBitmaskUtil() {}

    /**
     * Convierte una lista de respuestas con valores 0 o 1 en un entero de 64 bits (máscara de bits).
     * El índice del bit (0 a 46) corresponde a la posición ordinal de SeccionEnum.
     */
    public static long toBitmask(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }

        long mask = 0L;
        for (RespuestaItemDTO r : respuestas) {
            if (r == null || r.seccion() == null) continue;
            try {
                SeccionEnum seccion = SeccionEnum.valueOf(r.seccion());
                if (r.valor() != null && r.valor() == 1) {
                    mask |= (1L << seccion.ordinal());
                }
            } catch (IllegalArgumentException ignored) {
                // Secciones no reconocidas se ignoran en el bitmask
            }
        }
        return mask;
    }

    /**
     * Reconstruye la lista de respuestas de cada pregunta a partir del valor de 64 bits guardado.
     */
    public static List<RespuestaItemDTO> fromBitmask(long mask) {
        return fromBitmask(mask, null);
    }

    /**
     * Reconstruye la lista de respuestas vinculando las notas clínicas guardadas para cada pregunta.
     */
    public static List<RespuestaItemDTO> fromBitmask(long mask, java.util.Map<String, String> notas) {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        for (SeccionEnum seccion : SeccionEnum.values()) {
            boolean activa = (mask & (1L << seccion.ordinal())) != 0L;
            String nota = (notas != null) ? notas.get(seccion.name()) : null;
            lista.add(new RespuestaItemDTO(seccion.name(), activa ? 1 : 0, nota));
        }
        return lista;
    }

    /**
     * Extrae un mapa JSON compacto con solo las preguntas que contienen notas no vacías.
     */
    public static String extraerNotasJson(List<RespuestaItemDTO> respuestas, com.fasterxml.jackson.databind.ObjectMapper mapper) {
        if (respuestas == null || respuestas.isEmpty()) {
            return null;
        }
        java.util.Map<String, String> notasMap = new java.util.LinkedHashMap<>();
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
     * Parsea el JSON de notas de respuestas guardado en la base de datos a un mapa en memoria.
     */
    public static java.util.Map<String, String> parsearNotasJson(String json, com.fasterxml.jackson.databind.ObjectMapper mapper) {
        if (json == null || json.isBlank()) {
            return java.util.Collections.emptyMap();
        }
        try {
            return mapper.readValue(json, new com.fasterxml.jackson.core.type.TypeReference<java.util.Map<String, String>>() {});
        } catch (Exception e) {
            return java.util.Collections.emptyMap();
        }
    }
}
