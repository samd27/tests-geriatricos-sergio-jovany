package com.inger.geriatria.gds15.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;

import java.util.*;

public final class Gds15BitmaskUtil {

    private Gds15BitmaskUtil() {}

    /**
     * Codifica las respuestas Si/No de los 15 ítems en los primeros 15 bits de un entero de 64 bits.
     * Bit (i - 1): 1 = Sí, 0 = No.
     */
    public static long toBitmask(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }

        long mask = 0L;
        for (RespuestaItemDTO r : respuestas) {
            if (r != null && r.seccion() != null && r.valor() != null) {
                Optional<Gds15ItemEnum> itemOpt = Gds15ItemEnum.buscarPorCodigo(r.seccion());
                if (itemOpt.isPresent()) {
                    int num = itemOpt.get().getNumero();
                    boolean respondioSi = (r.valor() == 1);
                    if (respondioSi) {
                        mask |= (1L << (num - 1));
                    }
                }
            }
        }
        return mask;
    }

    /**
     * Reconstruye las 15 respuestas clínicas individuales a partir de la máscara de bits y notas opcionales.
     */
    public static List<RespuestaItemDTO> fromBitmask(long mask, Map<String, String> notas) {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        Gds15ItemEnum[] items = Gds15ItemEnum.values();

        for (int i = 0; i < items.length; i++) {
            Gds15ItemEnum item = items[i];
            boolean respondioSi = ((mask >> (item.getNumero() - 1)) & 1L) == 1L;
            int valor = respondioSi ? 1 : 0;
            String nota = (notas != null) ? notas.get(item.name()) : null;
            lista.add(new RespuestaItemDTO(item.name(), valor, nota));
        }

        return lista;
    }

    /**
     * Extrae un JSON compacto únicamente con los reactivos que contienen notas clínicas.
     */
    public static String extraerNotasJson(List<RespuestaItemDTO> respuestas, ObjectMapper mapper) {
        if (respuestas == null || respuestas.isEmpty()) {
            return null;
        }
        Map<String, String> notasMap = new LinkedHashMap<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r != null && r.seccion() != null && r.nota() != null && !r.nota().trim().isEmpty()) {
                Optional<Gds15ItemEnum> itemOpt = Gds15ItemEnum.buscarPorCodigo(r.seccion());
                String key = itemOpt.map(Enum::name).orElse(r.seccion().toUpperCase());
                notasMap.put(key, r.nota().trim());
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
     * Parsea el JSON almacenado de notas clínicas a un Map en memoria.
     */
    public static Map<String, String> parsearNotasJson(String json, ObjectMapper mapper) {
        if (json == null || json.trim().isEmpty()) {
            return Collections.emptyMap();
        }
        try {
            return mapper.readValue(json, new TypeReference<Map<String, String>>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }
}

