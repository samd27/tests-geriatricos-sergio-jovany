package com.inger.geriatria.oars.domain;

import com.inger.geriatria.oars.dto.request.RespuestaItemDTO;
import com.inger.geriatria.oars.dto.response.PreviewResponseDTO;
import com.inger.geriatria.oars.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class OarsCalculator {

    public static final int GRADO_MINIMO = 1;
    public static final int GRADO_MAXIMO = 6;

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, Integer edad, String observaciones) {
        Map<OarsItemEnum, Integer> mapaRespuestas = new LinkedHashMap<>();
        Map<String, Integer> puntajesPorItem = new LinkedHashMap<>();
        Map<String, String> clasificacionPorItem = new LinkedHashMap<>();

        if (respuestas != null) {
            for (RespuestaItemDTO r : respuestas) {
                OarsItemEnum.fromCodigo(r.seccion()).ifPresent(item ->
                        mapaRespuestas.put(item, r.valor())
                );
            }
        }

        for (OarsItemEnum item : OarsItemEnum.values()) {
            int val = mapaRespuestas.getOrDefault(item, 0);
            puntajesPorItem.put(item.name(), val);
            clasificacionPorItem.put(item.name(), clasificarItem(item, val));
        }

        int grado = determinarGrado(mapaRespuestas);

        String nivelRecursos;
        String interpretacion;
        String descripcion;

        switch (grado) {
            case 1 -> {
                nivelRecursos = "EXCELENTES_RECURSOS";
                interpretacion = "Excelentes recursos sociales (Grado 1)";
                descripcion = "Las relaciones sociales son muy satisfactorias (pregunta 13) y amplias (conoce cinco o más personas que podría visitar, hablarles o que le hablen por teléfono por lo menos una vez al día; tiene una persona en quien confiar, vive con cuatro o más personas, visita familiares o amigos por lo menos una vez por semana) y al menos una persona le cuidaría indefinidamente. (Guía INGER · Anexo 23).";
            }
            case 2 -> {
                nivelRecursos = "BUENOS_RECURSOS";
                interpretacion = "Buenos recursos sociales (Grado 2)";
                descripcion = "Las relaciones sociales son satisfactorias (pregunta 13) y adecuadas (conoce de tres a cuatro personas que podría visitar, hablarles o que le hablen por teléfono de dos a seis veces por semana; tiene una persona en quien confiar, vive al menos con tres personas, visita familiares o amigos por lo menos de una a tres veces al mes) y al menos una persona le cuidaría indefinidamente, o bien se podría obtener ayuda a corto plazo. (Guía INGER · Anexo 23).";
            }
            case 3 -> {
                nivelRecursos = "LIGERAMENTE_DETERIORADOS";
                interpretacion = "Recursos sociales ligeramente deteriorados (Grado 3)";
                descripcion = "Las relaciones sociales son insatisfactorias (pregunta 13) de mala calidad y escasas (conoce de una a dos personas que podría visitar, habla o le hablan por teléfono una vez por semana al menos; tiene una persona en quien confiar, vive al menos con dos personas, visita familiares o amigos por lo menos una vez cada tres meses) por lo menos una persona le cuidaría indefinidamente, o bien se podría obtener ayuda a corto plazo. (Guía INGER · Anexo 23).";
            }
            case 4 -> {
                nivelRecursos = "MODERADAMENTE_DETERIORADOS";
                interpretacion = "Recursos sociales moderadamente deteriorados (Grado 4)";
                descripcion = "Las relaciones sociales son insatisfactorias (pregunta 13) de mala calidad y escasas (conoce de una a dos personas que podría visitar, habla o le hablan por teléfono una vez por semana al menos; tiene una persona en quien confiar, vive con dos personas, visita familiares o amigos cada tres meses) y solo se podría obtener ayuda a corto plazo, o bien de vez en cuando. (Guía INGER · Anexo 23).";
            }
            case 5 -> {
                nivelRecursos = "BASTANTE_DETERIORADOS";
                interpretacion = "Recursos sociales bastante deteriorados (Grado 5)";
                descripcion = "Las relaciones sociales son insatisfactorias (pregunta 13) de muy mala calidad y escasas (no conoce personas que podría visitar, hablarles o que le hablen por teléfono una vez por semana al menos; no tiene personas en quien confiar, vive solo o con una persona, visita familiares o amigos cada seis meses) y solo se podría obtener ayuda a corto plazo y solo se conseguiría ayuda de vez en cuando. (Guía INGER · Anexo 23).";
            }
            default -> {
                grado = 6;
                nivelRecursos = "TOTALMENTE_DETERIORADOS";
                interpretacion = "Recursos sociales totalmente deteriorados (Grado 6)";
                descripcion = "Las relaciones sociales son muy insatisfactorias (pregunta 13) de muy mala calidad y escasas (no conoce personas que podría visitar, ninguna vez habla ni le hablan por teléfono; no tiene personas en quien confiar, vive solo, nunca visita familiares o amigos) y no se podría obtener ayuda de vez en cuando. (Guía INGER · Anexo 23).";
            }
        }

        ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                grado,
                nivelRecursos,
                puntajesPorItem,
                clasificacionPorItem,
                edad,
                observaciones
        );

        return new PreviewResponseDTO(resultado, interpretacion, descripcion);
    }

    /**
     * Determina el grado clínico (1 al 6) con base en las pautas oficiales del INGER.
     * La pregunta 13 es clave para determinar la categoría:
     * - P13: 3=Muy satisfactoria, 2=Satisfactoria, 1=Insatisfactoria, 0=Muy insatisfactoria
     */
    public static int determinarGrado(Map<OarsItemEnum, Integer> respuestas) {
        int p13 = respuestas.getOrDefault(OarsItemEnum.CONVIVENCIA_APOYO, 2);
        int p6 = respuestas.getOrDefault(OarsItemEnum.PERSONAS_CONOCE_VISITAR, 1);
        int p7 = respuestas.getOrDefault(OarsItemEnum.FRECUENCIA_LLAMADAS, 1);
        int p9 = respuestas.getOrDefault(OarsItemEnum.ALGUIEN_CONFIAR, 1);
        int p4 = respuestas.getOrDefault(OarsItemEnum.NUM_PERSONAS_VIVE, 1);
        int p5 = respuestas.getOrDefault(OarsItemEnum.FRECUENCIA_VISITAS, 3);
        int p12 = respuestas.getOrDefault(OarsItemEnum.AYUDA_ENFERMEDAD, 2);

        // 1. Caso Grado 1 (Excelentes):
        // P13 muy satisfactoria (3) + red amplia (P6>=3, P7>=3, P9==1, P4>=3, P5>=5, P12==3)
        if (p13 == 3 && p6 >= 2 && p7 >= 2 && p9 == 1 && p12 >= 2) {
            if (p6 >= 3 && p7 >= 3 && p4 >= 3 && p12 == 3) {
                return 1;
            }
            return 2;
        }

        // 2. Caso Grado 2 (Buenos):
        // P13 satisfactoria (2) o muy satisfactoria con red moderada
        if (p13 >= 2) {
            if (p6 >= 1 && p7 >= 1 && p9 == 1 && p12 >= 1) {
                return 2;
            }
            return 3;
        }

        // 3. Caso Grado 6 (Totalmente deteriorados):
        // P13 muy insatisfactoria (0) y aislamiento extremo (sin red, sin ayuda, vive solo)
        if (p13 == 0) {
            if (p6 == 0 && p7 == 0 && p9 == 0 && p4 == 0 && p12 == 0) {
                return 6;
            }
            if (p6 == 0 || p7 == 0 || p9 == 0) {
                return (p12 == 0) ? 6 : 5;
            }
            return 5;
        }

        // 4. Caso P13 == 1 (Insatisfactoria): categorizar entre 3, 4 y 5
        // Grado 5: Muy mala calidad, sin red para visitar (P6==0), no tiene en quien confiar (P9==0), vive solo (P4<=1)
        if (p6 == 0 && p9 == 0) {
            return (p12 == 0) ? 6 : 5;
        }
        if (p6 == 0 || p9 == 0 || (p4 <= 1 && p7 <= 1 && p12 <= 1)) {
            return 5;
        }

        // Grado 4: Conoce 1-2 (P6<=1), ayuda solo corto plazo o pasajera (P12<=2), vive con 2
        if (p12 <= 1 || (p6 <= 1 && p5 <= 2 && p12 <= 2)) {
            return 4;
        }

        // Grado 3: Tiene alguien en quien confiar (P9==1), conoce 1-2 personas, ayuda indefinida o corto plazo (P12>=2)
        return 3;
    }

    private String clasificarItem(OarsItemEnum item, int valor) {
        return switch (item) {
            case ESTADO_CIVIL -> switch (valor) {
                case 0 -> "Soltero(a)";
                case 1 -> "Casado(a) o Unión Libre";
                case 2 -> "Viudo(a)";
                case 3 -> "Divorciado(a)";
                default -> "Separado(a)";
            };
            case VIVE_ESPOSO -> (valor == 1) ? "Sí vive su esposo(a)" : (valor == 0 ? "No vive su esposo(a)" : "No aplica");
            case CON_QUIEN_VIVE -> switch (valor) {
                case 0 -> "Vive solo / Nadie";
                case 1 -> "Esposo(a)";
                case 2 -> "Hijos(as)";
                case 3 -> "Nietos(as)";
                case 4 -> "Padres";
                case 5 -> "Hermanos(as)";
                case 6 -> "Otros familiares";
                case 7 -> "Amigos(as)";
                case 8 -> "Cuidadores pagados";
                default -> "Otros";
            };
            case NUM_PERSONAS_VIVE -> valor + (valor == 1 ? " persona" : " personas");
            case FRECUENCIA_VISITAS -> switch (valor) {
                case 0 -> "Nunca";
                case 1 -> "Cada seis meses";
                case 2 -> "Cada tres meses";
                case 3 -> "Cada mes";
                case 4 -> "Menos de una vez al mes o vacaciones";
                case 5 -> "Menos de una vez a la semana";
                case 6 -> "1 - 3 veces a la semana";
                default -> "Más de cuatro veces a la semana";
            };
            case PERSONAS_CONOCE_VISITAR -> switch (valor) {
                case 0 -> "Ninguna";
                case 1 -> "Una ó dos";
                case 2 -> "De tres a cuatro";
                default -> "Cinco ó más";
            };
            case FRECUENCIA_LLAMADAS -> switch (valor) {
                case 0 -> "Ninguna vez";
                case 1 -> "Una vez a la semana";
                case 2 -> "Dos a seis veces a la semana";
                case 3 -> "Más de seis veces a la semana";
                default -> "Una vez al día";
            };
            case TIEMPO_NO_CONVIVIENTES -> switch (valor) {
                case 0 -> "Ninguna vez";
                case 1 -> "Una vez";
                case 2 -> "2 - 6 veces";
                default -> "Más de seis veces";
            };
            case ALGUIEN_CONFIAR -> (valor == 1) ? "Sí tiene en quién confiar" : "No tiene en quién confiar";
            case SIENTE_SOLEDAD -> switch (valor) {
                case 0 -> "Casi nunca";
                case 1 -> "Algunas veces";
                default -> "A menudo";
            };
            case VER_FAMILIARES_AMIGOS -> (valor == 1) ? "Tan a menudo como quisiera" : "Algo triste por la poca frecuencia";
            case AYUDA_ENFERMEDAD -> switch (valor) {
                case 0 -> "No tendría quién le preste ayuda";
                case 1 -> "Sí: Sólo de forma pasajera";
                case 2 -> "Sí: Corto período (semanas a 6 meses)";
                default -> "Sí: De forma indefinida";
            };
            case CONVIVENCIA_APOYO -> switch (valor) {
                case 0 -> "Muy insatisfactoria";
                case 1 -> "Insatisfactoria";
                case 2 -> "Satisfactoria";
                default -> "Muy satisfactoria";
            };
        };
    }
}

