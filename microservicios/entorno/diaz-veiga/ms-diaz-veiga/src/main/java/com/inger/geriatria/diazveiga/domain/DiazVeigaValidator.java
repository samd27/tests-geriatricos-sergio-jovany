package com.inger.geriatria.diazveiga.domain;

import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;
import com.inger.geriatria.diazveiga.dto.request.TestRequestDTO;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Component
public class DiazVeigaValidator {

    public void validarPayload(TestRequestDTO request) {
        if (request == null) {
            throw new IllegalArgumentException("El cuerpo de la solicitud no puede ser nulo");
        }
        if (request.idPaciente() == null || request.idPaciente().trim().isEmpty()) {
            throw new IllegalArgumentException("El idPaciente es obligatorio");
        }
        if (request.fechaCreacion() == null) {
            throw new IllegalArgumentException("La fechaCreacion es obligatoria");
        }
        if (request.respuestas() == null || request.respuestas().isEmpty()) {
            throw new IllegalArgumentException("El listado de respuestas del Inventario Díaz-Veiga es obligatorio");
        }

        Map<DiazVeigaItemEnum, Integer> mapa = new EnumMap<>(DiazVeigaItemEnum.class);
        for (RespuestaItemDTO r : request.respuestas()) {
            if (r.seccion() == null || r.seccion().trim().isEmpty()) {
                throw new IllegalArgumentException("Cada respuesta debe contener un identificador de sección válido");
            }
            if (r.valor() == null || r.valor() < 0) {
                throw new IllegalArgumentException("El valor de la respuesta no puede ser nulo ni negativo");
            }

            DiazVeigaItemEnum item = DiazVeigaItemEnum.fromCodigo(r.seccion())
                    .orElseThrow(() -> new IllegalArgumentException("Código de sección Díaz-Veiga no reconocido: " + r.seccion()));

            if (r.valor() > item.getValorMaximo()) {
                throw new IllegalArgumentException(String.format(
                        "El valor %d excede el máximo permitido (%d) para el reactivo %s (%s)",
                        r.valor(), item.getValorMaximo(), item.getCodigo(), item.name()
                ));
            }
            if (mapa.containsKey(item)) {
                throw new IllegalArgumentException("Reactivo duplicado en la solicitud: " + item.getCodigo());
            }
            mapa.put(item, r.valor());
        }

        // Bloque I: Identificación (todos obligatorios con rango específico)
        validarItemObligatorio(mapa, DiazVeigaItemEnum.ESTADO_CIVIL, 1, 3);
        validarItemObligatorio(mapa, DiazVeigaItemEnum.TIENE_HIJOS, 1, 2);
        validarItemObligatorio(mapa, DiazVeigaItemEnum.TIENE_PARIENTES, 1, 2);
        validarItemObligatorio(mapa, DiazVeigaItemEnum.TIENE_AMIGOS, 1, 2);

        // Bloque II: Análisis condicional de las 4 redes
        validarRedCondicional(
                mapa,
                "Cónyuge",
                mapa.get(DiazVeigaItemEnum.ESTADO_CIVIL) == 1,
                List.of(DiazVeigaItemEnum.CONYUGE_FRECUENCIA, DiazVeigaItemEnum.CONYUGE_APOYO, DiazVeigaItemEnum.CONYUGE_SATISFACCION)
        );
        validarRedCondicional(
                mapa,
                "Hijos",
                mapa.get(DiazVeigaItemEnum.TIENE_HIJOS) == 1,
                List.of(DiazVeigaItemEnum.HIJOS_FRECUENCIA, DiazVeigaItemEnum.HIJOS_APOYO, DiazVeigaItemEnum.HIJOS_SATISFACCION)
        );
        validarRedCondicional(
                mapa,
                "Familiares próximos",
                mapa.get(DiazVeigaItemEnum.TIENE_PARIENTES) == 1,
                List.of(DiazVeigaItemEnum.FAMILIARES_FRECUENCIA, DiazVeigaItemEnum.FAMILIARES_APOYO, DiazVeigaItemEnum.FAMILIARES_SATISFACCION)
        );
        validarRedCondicional(
                mapa,
                "Amigos",
                mapa.get(DiazVeigaItemEnum.TIENE_AMIGOS) == 1,
                List.of(DiazVeigaItemEnum.AMIGOS_FRECUENCIA, DiazVeigaItemEnum.AMIGOS_APOYO, DiazVeigaItemEnum.AMIGOS_SATISFACCION)
        );
    }

    private void validarItemObligatorio(Map<DiazVeigaItemEnum, Integer> mapa, DiazVeigaItemEnum item, int min, int max) {
        Integer valor = mapa.get(item);
        if (valor == null) {
            throw new IllegalArgumentException(String.format("El reactivo de identificación %s (%s) es obligatorio", item.getCodigo(), item.name()));
        }
        if (valor < min || valor > max) {
            throw new IllegalArgumentException(String.format("El valor %d no es válido para %s (rango %d-%d)", valor, item.getCodigo(), min, max));
        }
    }

    private void validarRedCondicional(Map<DiazVeigaItemEnum, Integer> mapa, String nombreRed, boolean redActiva, List<DiazVeigaItemEnum> items) {
        for (DiazVeigaItemEnum item : items) {
            Integer valor = mapa.get(item);
            if (redActiva) {
                if (valor == null || valor < 1 || valor > item.getValorMaximo()) {
                    throw new IllegalArgumentException(String.format(
                            "El reactivo %s (%s) es obligatorio y debe estar entre 1 y %d cuando la red %s está activa",
                            item.getCodigo(), item.name(), item.getValorMaximo(), nombreRed
                    ));
                }
            } else if (valor != null && valor != 0) {
                throw new IllegalArgumentException(String.format(
                        "El reactivo %s (%s) debe ser 0 (No aplica) u omitirse cuando la red %s no aplica",
                        item.getCodigo(), item.name(), nombreRed
                ));
            }
        }
    }
}

