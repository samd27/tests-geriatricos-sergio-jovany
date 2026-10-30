package com.inger.geriatria.barreras.domain;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.response.PreviewResponseDTO;
import com.inger.geriatria.barreras.dto.response.ResultadoDetalleDTO;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Component
public class BarrerasCalculator {

    public PreviewResponseDTO calcular(List<RespuestaItemDTO> respuestas, String otrasBarreras) {
        Map<String, Integer> map = respuestas.stream()
                .collect(Collectors.toMap(RespuestaItemDTO::seccion, RespuestaItemDTO::valor, (a, b) -> a));

        // 1. Barreras de movilidad dentro del domicilio
        boolean barrerasDomicilio = esCero(map, "DOM_ESPACIO_SUFICIENTE")
                || esCero(map, "DOM_VIVIENDA_ADAPTADA")
                || esCero(map, "DOM_VIVIENDA_IDONEA");

        // 2. Barreras de movilidad fuera del domicilio
        boolean barrerasExterior = esCero(map, "EXT_TRASLADO_SIN_PROBLEMAS")
                || esCero(map, "EXT_PEATONES_LIBRE")
                || esCero(map, "EXT_ACERAS_MANTENIMIENTO")
                || esCero(map, "EXT_ACERAS_LIBRES")
                || esCero(map, "EXT_TRANSITO_RESPETO")
                || esCero(map, "EXT_EDIFICIOS_ACCESIBLES");

        // 3. Barreras de movilidad en el transporte
        boolean barrerasTransporte = esCero(map, "TRA_PRECIO_ACCESIBLE")
                || esCero(map, "TRA_CONFIABLE_FRECUENTE")
                || esCero(map, "TRA_RUTAS_ADECUADAS")
                || esCero(map, "TRA_VEHICULOS_ACCESIBLES")
                || esCero(map, "TRA_PARADAS_ADECUADAS")
                || esCero(map, "TRA_CONDUCTOR_ACTITUD")
                || esCero(map, "TRA_CAMINOS_ESTADO");

        // 4. Barreras para la actividad física
        boolean hayBarrerasActividadFisica = esCero(map, "ACT_COMUNIDAD_PROMUEVE")
                || esCero(map, "ACT_INSTALACIONES_ADECUADAS")
                || esCero(map, "ACT_COMUNIDAD_SEGURA")
                || esCero(map, "ACT_FLUJO_VEHICULAR")
                || esCero(map, "ACT_SABE_INICIAR")
                || esCero(map, "ACT_TIEMPO");
        String barrerasActividadFisica = hayBarrerasActividadFisica ? "PRESENCIA" : "AUSENCIA";

        // 5. Barreras para la accesibilidad a dispositivos auxiliares
        boolean requiereAuxiliar = esUno(map, "AUX_PRESCRIPCION") || esUno(map, "AUX_REQUIERE");
        boolean noDispone = requiereAuxiliar && esCero(map, "AUX_DISPONE");
        String barrerasDispositivos = noDispone ? "PRESENCIA" : "AUSENCIA";

        // 6. Barreras para la participación social / recreación
        boolean hayBarrerasSocial = esCero(map, "SOC_LUGARES_ENCUENTRO")
                || esCero(map, "SOC_ACTIVIDADES_COMUNIDAD")
                || esUno(map, "SOC_PRECIO_PROBLEMA")
                || esCero(map, "SOC_UBICACION_CONVENIENTE")
                || esCero(map, "SOC_HORARIO_CONVENIENTE");
        String barrerasSocial = hayBarrerasSocial ? "PRESENCIA" : "AUSENCIA";

        ResultadoDetalleDTO resultado = new ResultadoDetalleDTO(
                barrerasDomicilio,
                barrerasExterior,
                barrerasTransporte,
                barrerasActividadFisica,
                barrerasDispositivos,
                barrerasSocial,
                otrasBarreras != null ? otrasBarreras : ""
        );

        // Generación de interpretación clínica descriptiva según INGER
        List<String> hallazgos = new ArrayList<>();
        if (barrerasDomicilio) hallazgos.add("movilidad en domicilio");
        if (barrerasExterior) hallazgos.add("movilidad en entorno exterior");
        if (barrerasTransporte) hallazgos.add("acceso a transporte publico");
        if ("PRESENCIA".equals(barrerasActividadFisica)) hallazgos.add("actividad fisica");
        if ("PRESENCIA".equals(barrerasDispositivos)) hallazgos.add("disponibilidad de dispositivos auxiliares");
        if ("PRESENCIA".equals(barrerasSocial)) hallazgos.add("participacion social y recreacion");

        String interpretacion;
        String descripcion;

        if (hallazgos.isEmpty()) {
            interpretacion = "Ausencia de barreras significativas en el entorno fisico";
            descripcion = "El entorno evaluado es idoneo y favorece la movilidad, autonomia, participacion comunitaria y realizacion segura de actividades de la persona mayor.";
        } else {
            interpretacion = "Presencia de barreras en el entorno fisico y movilidad";
            descripcion = "Se detectan limitaciones criticas para la persona mayor asociadas a: " + String.join(", ", hallazgos) +
                    ". Se sugiere gestion multidisciplinaria para adaptacion del entorno y facilitacion de ayudas tecnicas.";
        }

        return new PreviewResponseDTO(resultado, interpretacion, descripcion);
    }

    private boolean esCero(Map<String, Integer> map, String key) {
        Integer val = map.get(key);
        return val != null && val == 0;
    }

    private boolean esUno(Map<String, Integer> map, String key) {
        Integer val = map.get(key);
        return val != null && val == 1;
    }
}
