package com.inger.geriatria.barreras.domain;

import lombok.Getter;

@Getter
public enum SeccionEnum {
    // 1. Movilidad dentro del domicilio
    DOM_ESPACIO_SUFICIENTE("¿En su hogar existe el espacio suficiente para permitir su libre movimiento?"),
    DOM_VIVIENDA_ADAPTADA("¿Su vivienda está adaptada para una persona mayor?"),
    DOM_VIVIENDA_IDONEA("¿Considera que su vivienda es la idónea de acuerdo a su condición de salud?"),
    DOM_EQUIPAMIENTO_DISP("¿El equipamiento para modificar su vivienda está disponible?"),
    DOM_POSIBILIDAD_CAMBIO("¿Está usted en posibilidades de cambiar a una vivienda mejor adaptada?"),

    // 2. Movilidad fuera del domicilio
    EXT_TRASLADO_SIN_PROBLEMAS("Cuando sale del hogar, ¿puede realizar su traslado sin problemas?"),
    EXT_PEATONES_LIBRE("¿El camino para los peatones está libre de obstrucciones?"),
    EXT_ACERAS_MANTENIMIENTO("¿En su comunidad, las aceras presentan un correcto mantenimiento?"),
    EXT_ACERAS_LIBRES("¿Las aceras están libres de obstrucciones?"),
    EXT_TRANSITO_RESPETO("¿Considera que las normas y reglas de tránsito se respetan?"),
    EXT_EDIFICIOS_ACCESIBLES("¿Los edificios públicos que visita son accesibles?"),

    // 3. Barreras para la actividad física
    ACT_REALIZA_ACTIVIDAD("¿Realiza actividad física en la comunidad y/o en el hogar?"),
    ACT_INTERES("¿Se encuentra interesado en realizar actividad física?"),
    ACT_SALUD_PERMITE("¿Considera que su situación de salud le permite realizar actividad física?"),
    ACT_COMUNIDAD_PROMUEVE("¿En su comunidad se promueve la actividad física?"),
    ACT_INSTALACIONES_ADECUADAS("¿Instalaciones para actividad física toman en cuenta necesidades de adultos mayores?"),
    ACT_COMUNIDAD_SEGURA("¿Considera que su comunidad es segura para realizar actividad física?"),
    ACT_FLUJO_VEHICULAR("¿Considera que el flujo vehicular le permite realizar actividad física?"),
    ACT_TIEMPO("¿Tiene usted el tiempo para realizar actividad física?"),
    ACT_SABE_INICIAR("¿Sabe cómo iniciar un programa seguro de actividad física en casa?"),
    ACT_TRABAJO_PROMUEVE("¿En su lugar de trabajo se promueve la actividad física?"),
    ACT_REALIZA_EN_TRABAJO("¿Realiza actividad física en su trabajo?"),
    ACT_PRESCRIPCION_MEDICA("Cuando ha acudido a consulta, ¿le han prescrito actividad física?"),

    // 4. Barreras para la participación social
    SOC_LUGARES_ENCUENTRO("¿Conoce los lugares de encuentro que incluyan a personas mayores en su comunidad?"),
    SOC_ACTIVIDADES_COMUNIDAD("¿Sectores público y privado realizan actividades de participación?"),
    SOC_PARTICIPA_ACTIVIDADES("¿Participa en actividades comunitarias?"),
    SOC_UBICACION_CONVENIENTE("¿Considera que la ubicación es conveniente?"),
    SOC_HORARIO_CONVENIENTE("¿Considera que el horario es conveniente?"),
    SOC_ADMISION_ABIERTA("¿La admisión para participantes es abierta?"),
    SOC_PRECIO_PROBLEMA("¿El precio para participar constituye algún problema?"),
    SOC_CONOCE_GAMA("¿Conoce la gama de actividades que puede realizar en su comunidad?"),
    SOC_TIENE_INTERES("¿Tiene interés en llevarlas a cabo?"),
    SOC_DIFERENTES_EDADES("¿Considera que las actividades estimulan participación intergeneracional?"),
    SOC_USO_COMPARTIDO("¿Instalaciones promueven el uso compartido para distintas edades?"),
    SOC_ACERCAMIENTO_VECINOS("¿Lugares y actividades promueven el intercambio vecinal?"),

    // 5. Barreras para la movilidad en el transporte
    TRA_PRECIO_ACCESIBLE("¿El transporte público es accesible en cuanto a precio?"),
    TRA_CONFIABLE_FRECUENTE("¿Considera que el transporte público es confiable y frecuente?"),
    TRA_RUTAS_ADECUADAS("¿Considera que las rutas son adecuadas a sus necesidades?"),
    TRA_VEHICULOS_ACCESIBLES("¿Considera que los vehículos son accesibles?"),
    TRA_PARADAS_ADECUADAS("¿Considera que las paradas del transporte son adecuadas?"),
    TRA_CONDUCTOR_ACTITUD("¿Considera que la actitud del conductor es la correcta?"),
    TRA_CAMINOS_ESTADO("¿Considera que los caminos presentan buen estado de conservación?"),

    // 6. Dispositivos auxiliares
    AUX_PRESCRIPCION("¿Le han prescrito dispositivos auxiliares o ayudas técnicas?"),
    AUX_REQUIERE("¿Considera que requiere de ellos?"),
    AUX_DISPONE("¿Dispone de ellos?"),
    AUX_GRATUITA_GOBIERNO("¿Se los han ofrecido de manera gratuita en el gobierno?"),
    AUX_ACUDIDO_OTRO_LUGAR("¿Ha acudido a algún otro lugar para apoyo con ellos?");

    private final String descripcionPregunta;

    SeccionEnum(String descripcionPregunta) {
        this.descripcionPregunta = descripcionPregunta;
    }
}
