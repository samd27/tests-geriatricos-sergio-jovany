package com.inger.geriatria.diazveiga.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;

import java.util.*;

/**
 * Utilidad para empaquetar los 16 reactivos del Inventario Díaz-Veiga en un BIGINT de 64 bits.
 * Usa 3 bits por reactivo (rango 0..7, 48 bits utilizados), evitando el bit de signo 63.
 */
public final class DiazVeigaBitmaskUtil {

    private static final int BITS_PER_ITEM = 3;
    private static final long MASK = (1L << BITS_PER_ITEM) - 1L; // 0x7

    private DiazVeigaBitmaskUtil() {}

    public static long toBitmask(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }
        long mask = 0L;
        for (RespuestaItemDTO r : respuestas) {
            Optional<DiazVeigaItemEnum> itemOpt = DiazVeigaItemEnum.fromCodigo(r.seccion());
            if (itemOpt.isPresent()) {
                DiazVeigaItemEnum item = itemOpt.get();
                int raw = r.valor() != null ? r.valor() : 0;
                long val = Math.clamp(raw, 0, (int) MASK);
                int shift = item.getBitOffset() * BITS_PER_ITEM;
                mask |= (val << shift);
            }
        }
        return mask;
    }

    public static List<RespuestaItemDTO> fromBitmask(long bitmask, Map<String, String> notas) {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        for (DiazVeigaItemEnum item : DiazVeigaItemEnum.values()) {
            int shift = item.getBitOffset() * BITS_PER_ITEM;
            int valor = (int) ((bitmask >>> shift) & MASK);
            String nota = (notas != null)
                    ? notas.getOrDefault(item.name(), notas.get(item.getCodigo()))
                    : null;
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
                String clave = DiazVeigaItemEnum.fromCodigo(r.seccion())
                        .map(Enum::name)
                        .orElse(r.seccion().trim());
                notasMap.put(clave, r.nota().trim());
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

