package com.inger.geriatria.oars.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.oars.dto.request.RespuestaItemDTO;

import java.util.*;

public final class OarsBitmaskUtil {

    private static final int BITS_PER_ITEM = 4;
    private static final long MASK = (1L << BITS_PER_ITEM) - 1L; // 0xF (15)

    private OarsBitmaskUtil() {}

    public static long toBitmask(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }
        long mask = 0L;
        for (RespuestaItemDTO r : respuestas) {
            Optional<OarsItemEnum> itemOpt = OarsItemEnum.fromCodigo(r.seccion());
            if (itemOpt.isPresent()) {
                OarsItemEnum item = itemOpt.get();
                long val = Math.clamp(r.valor(), 0, (int) MASK);
                int shift = item.getBitOffset() * BITS_PER_ITEM;
                mask |= (val << shift);
            }
        }
        return mask;
    }

    public static List<RespuestaItemDTO> fromBitmask(long bitmask, Map<String, String> notas) {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        for (OarsItemEnum item : OarsItemEnum.values()) {
            int shift = item.getBitOffset() * BITS_PER_ITEM;
            int valor = (int) ((bitmask >>> shift) & MASK);
            String nota = (notas != null) ? notas.get(item.name()) : null;
            lista.add(new RespuestaItemDTO(item.name(), valor, nota));
        }
        return lista;
    }

    public static String serializarNotasJson(List<RespuestaItemDTO> respuestas, ObjectMapper mapper) {
        if (respuestas == null || respuestas.isEmpty() || mapper == null) {
            return null;
        }
        Map<String, String> notasMap = new LinkedHashMap<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r.nota() != null && !r.nota().isBlank()) {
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

    public static Map<String, String> parsearNotasJson(String json, ObjectMapper mapper) {
        if (json == null || json.isBlank() || mapper == null) {
            return Collections.emptyMap();
        }
        try {
            return mapper.readValue(json, new TypeReference<Map<String, String>>() {});
        } catch (Exception e) {
            return Collections.emptyMap();
        }
    }
}

