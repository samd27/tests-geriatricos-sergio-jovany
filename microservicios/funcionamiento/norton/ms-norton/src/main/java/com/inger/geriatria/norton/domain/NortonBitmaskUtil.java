package com.inger.geriatria.norton.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.norton.dto.request.RespuestaItemDTO;
import lombok.extern.slf4j.Slf4j;

import java.util.*;

@Slf4j
public class NortonBitmaskUtil {

    private static final int BITS_PER_ITEM = 3;
    private static final long MASK = (1L << BITS_PER_ITEM) - 1L; // 0b111 (7)

    public static long toBitmask(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }

        Map<NortonCriterioEnum, Integer> mapa = new EnumMap<>(NortonCriterioEnum.class);
        for (RespuestaItemDTO r : respuestas) {
            NortonCriterioEnum.fromCodigo(r.seccion()).ifPresent(item ->
                    mapa.put(item, Math.max(0, Math.min(7, r.valor())))
            );
        }

        long bitmask = 0L;
        NortonCriterioEnum[] items = NortonCriterioEnum.values();
        for (int i = 0; i < items.length; i++) {
            int valor = mapa.getOrDefault(items[i], 0);
            long shifted = ((long) valor & MASK) << (i * BITS_PER_ITEM);
            bitmask |= shifted;
        }

        return bitmask;
    }

    public static List<RespuestaItemDTO> fromBitmask(long bitmask, Map<String, String> notasMap) {
        List<RespuestaItemDTO> lista = new ArrayList<>();
        NortonCriterioEnum[] items = NortonCriterioEnum.values();

        for (int i = 0; i < items.length; i++) {
            NortonCriterioEnum item = items[i];
            int valor = (int) ((bitmask >>> (i * BITS_PER_ITEM)) & MASK);
            String nota = (notasMap != null) ? notasMap.get(item.name()) : null;
            lista.add(new RespuestaItemDTO(item.name(), valor, nota));
        }

        return lista;
    }

    public static String serializarNotasJson(List<RespuestaItemDTO> respuestas, ObjectMapper objectMapper) {
        if (respuestas == null || respuestas.isEmpty() || objectMapper == null) {
            return null;
        }

        Map<String, String> notas = new LinkedHashMap<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r.nota() != null && !r.nota().isBlank()) {
                NortonCriterioEnum.fromCodigo(r.seccion()).ifPresent(item ->
                        notas.put(item.name(), r.nota().trim())
                );
            }
        }

        if (notas.isEmpty()) {
            return null;
        }

        try {
            return objectMapper.writeValueAsString(notas);
        } catch (Exception e) {
            log.warn("Error serializando notas de Norton a JSON: {}", e.getMessage());
            return null;
        }
    }

    public static Map<String, String> parsearNotasJson(String notasJson, ObjectMapper objectMapper) {
        if (notasJson == null || notasJson.isBlank() || objectMapper == null) {
            return Collections.emptyMap();
        }

        try {
            return objectMapper.readValue(notasJson, new TypeReference<Map<String, String>>() {});
        } catch (Exception e) {
            log.warn("Error deserializando notas de Norton desde JSON: {}", e.getMessage());
            return Collections.emptyMap();
        }
    }
}

