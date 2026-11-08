package com.inger.geriatria.cesd7.domain;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;

import java.util.*;

public final class Cesd7BitmaskUtil {

    private Cesd7BitmaskUtil() {}

    /**
     * Empaqueta las 7 respuestas en un valor numérico de 14 bits (2 bits por reactivo).
     * Cada reactivo tiene valores válidos de 0 a 3.
     */
    public static long toBitmask(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null || respuestas.isEmpty()) {
            return 0L;
        }

        long bitmask = 0L;
        for (RespuestaItemDTO r : respuestas) {
            Optional<Cesd7ItemEnum> itemOpt = Cesd7ItemEnum.fromCodigo(r.seccion());
            if (itemOpt.isPresent()) {
                Cesd7ItemEnum item = itemOpt.get();
                long valor = Math.max(0, Math.min(3, r.valor()));
                long shift = item.getBitShift();
                bitmask |= (valor & 0x03L) << shift;
            }
        }
        return bitmask;
    }

    /**
     * Desempaqueta las 7 respuestas clínicas y asocia sus respectivas notas desde la máscara de bits.
     */
    public static List<RespuestaItemDTO> fromBitmask(long bitmask, Map<String, String> notasMap) {
        List<RespuestaItemDTO> lista = new ArrayList<>(7);
        for (Cesd7ItemEnum item : Cesd7ItemEnum.values()) {
            long shift = item.getBitShift();
            int valor = (int) ((bitmask >> shift) & 0x03L);
            String nota = notasMap != null ? notasMap.get(item.name()) : null;
            lista.add(new RespuestaItemDTO(item.name(), valor, nota));
        }
        return lista;
    }

    public static Map<String, String> extraerNotasMap(List<RespuestaItemDTO> respuestas) {
        if (respuestas == null) {
            return Collections.emptyMap();
        }
        Map<String, String> mapa = new LinkedHashMap<>();
        for (RespuestaItemDTO r : respuestas) {
            if (r.nota() != null && !r.nota().isBlank()) {
                Cesd7ItemEnum.fromCodigo(r.seccion()).ifPresent(item ->
                        mapa.put(item.name(), r.nota().trim())
                );
            }
        }
        return mapa;
    }

    public static String serializarNotasJson(Map<String, String> notas, ObjectMapper mapper) {
        if (notas == null || notas.isEmpty()) {
            return null;
        }
        try {
            return mapper.writeValueAsString(notas);
        } catch (Exception e) {
            return null;
        }
    }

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

