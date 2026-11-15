package com.inger.geriatria.diazveiga.domain;

import com.inger.geriatria.diazveiga.dto.request.RespuestaItemDTO;
import com.inger.geriatria.diazveiga.dto.response.PreviewResponseDTO;
import com.inger.geriatria.diazveiga.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class DiazVeigaCalculator {

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, Integer edad, String observaciones) {
        Map<DiazVeigaItemEnum, Integer> mapaRespuestas = new EnumMap<>(DiazVeigaItemEnum.class);
        Map<String, Integer> puntajesPorItem = new LinkedHashMap<>();
        Map<String, String> clasificacionPorItem = new LinkedHashMap<>();

        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                DiazVeigaItemEnum.fromCodigo(r.seccion()).ifPresent(item ->
                        mapaRespuestas.put(item, r.valor())
                );
            }
        }

        for (DiazVeigaItemEnum item : DiazVeigaItemEnum.values()) {
            int val = mapaRespuestas.getOrDefault(item, 0);
            puntajesPorItem.put(item.name(), val);
            clasificacionPorItem.put(item.name(), clasificarItem(item, val));
        }

        boolean conyugeActivo = mapaRespuestas.getOrDefault(DiazVeigaItemEnum.ESTADO_CIVIL, 0) == 1;
        boolean hijosActivo = mapaRespuestas.getOrDefault(DiazVeigaItemEnum.TIENE_HIJOS, 0) == 1;
        boolean familiaresActivo = mapaRespuestas.getOrDefault(DiazVeigaItemEnum.TIENE_PARIENTES, 0) == 1;
        boolean amigosActivo = mapaRespuestas.getOrDefault(DiazVeigaItemEnum.TIENE_AMIGOS, 0) == 1;

        List<String> resumenRedes = new ArrayList<>();
        if (conyugeActivo) {
            resumenRedes.add(describirRed(
                    "Cónyuge",
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.CONYUGE_FRECUENCIA, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.CONYUGE_APOYO, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.CONYUGE_SATISFACCION, 0)
            ));
        }
        if (hijosActivo) {
            resumenRedes.add(describirRed(
                    "Hijos",
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.HIJOS_FRECUENCIA, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.HIJOS_APOYO, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.HIJOS_SATISFACCION, 0)
            ));
        }
        if (familiaresActivo) {
            resumenRedes.add(describirRed(
                    "Familiares próximos",
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.FAMILIARES_FRECUENCIA, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.FAMILIARES_APOYO, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.FAMILIARES_SATISFACCION, 0)
            ));
        }
        if (amigosActivo) {
            resumenRedes.add(describirRed(
                    "Amigos",
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.AMIGOS_FRECUENCIA, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.AMIGOS_APOYO, 0),
                    mapaRespuestas.getOrDefault(DiazVeigaItemEnum.AMIGOS_SATISFACCION, 0)
            ));
        }

        int redesActivas = resumenRedes.size();
        String nivelRecursos = switch (redesActivas) {
            case 0 -> "SIN_REDES_ACTIVAS";
            case 1 -> "UNA_RED_ACTIVA";
            case 2 -> "DOS_REDES_ACTIVAS";
            case 3 -> "TRES_REDES_ACTIVAS";
            default -> "CUATRO_REDES_ACTIVAS";
        };

        String interpretacion = switch (redesActivas) {
            case 0 -> "Sin redes sociales activas registradas (0 de 4)";
            case 1 -> "1 red social activa registrada (descriptivo)";
            default -> String.format("%d redes sociales activas registradas (descriptivo)", redesActivas);
        };

        StringBuilder descripcion = new StringBuilder();
        if (redesActivas == 0) {
            descripcion.append("La persona mayor no reporta vínculos activos con cónyuge, hijos, familiares próximos ni amigos al momento del inventario. ");
        } else {
            descripcion.append("Perfil descriptivo de redes próximas reportadas: ")
                    .append(String.join("; ", resumenRedes))
                    .append(". ");
        }
        descripcion.append("Este inventario identifica elementos descriptivos sobre qué personas son próximas, qué tipo de apoyo proporcionan y el grado de satisfacción recibido (Guía INGER · Anexo 24).");

        ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                redesActivas,
                nivelRecursos,
                puntajesPorItem,
                clasificacionPorItem,
                edad,
                observaciones
        );

        return new PreviewResponseDTO(resultado, interpretacion, descripcion.toString());
    }

    private String describirRed(String nombreRed, int freq, int apoyo, int satisfaccion) {
        return String.format(
                "%s (Frecuencia: %s; Apoyo: %s; Satisfacción: %s)",
                nombreRed,
                etiquetaFrecuencia(freq),
                etiquetaApoyo(apoyo),
                etiquetaSatisfaccion(satisfaccion)
        );
    }

    private String clasificarItem(DiazVeigaItemEnum item, int valor) {
        return switch (item) {
            case ESTADO_CIVIL -> switch (valor) {
                case 1 -> "Casado/a";
                case 2 -> "Soltero/a";
                case 3 -> "Viudo/a";
                default -> "Sin registro";
            };
            case TIENE_HIJOS, TIENE_PARIENTES, TIENE_AMIGOS -> switch (valor) {
                case 1 -> "Sí";
                case 2 -> "No";
                default -> "Sin registro";
            };
            case CONYUGE_FRECUENCIA, HIJOS_FRECUENCIA, FAMILIARES_FRECUENCIA, AMIGOS_FRECUENCIA ->
                    etiquetaFrecuencia(valor);
            case CONYUGE_APOYO, HIJOS_APOYO, FAMILIARES_APOYO, AMIGOS_APOYO ->
                    etiquetaApoyo(valor);
            case CONYUGE_SATISFACCION, HIJOS_SATISFACCION, FAMILIARES_SATISFACCION, AMIGOS_SATISFACCION ->
                    etiquetaSatisfaccion(valor);
        };
    }

    private String etiquetaFrecuencia(int valor) {
        return switch (valor) {
            case 1 -> "1: Menos de una vez al mes";
            case 2 -> "2: 1 o 2 veces al mes";
            case 3 -> "3: 1 vez a la semana o más";
            default -> "No aplica";
        };
    }

    private String etiquetaApoyo(int valor) {
        return switch (valor) {
            case 1 -> "a: Apoyo emocional";
            case 2 -> "b: Apoyo instrumental";
            default -> "No aplica";
        };
    }

    private String etiquetaSatisfaccion(int valor) {
        return switch (valor) {
            case 1 -> "1: Poco";
            case 2 -> "2: Algo";
            case 3 -> "3: Mucho";
            default -> "No aplica";
        };
    }
}

