package com.inger.geriatria.carg.domain;

import org.springframework.stereotype.Component;

import java.util.*;

@Component
public class CargCalculator {

    public CalculoClinicoCarg calcular(Map<String, Number> respuestas, Map<String, String> notas, Integer edad) {
        if (respuestas == null) {
            respuestas = Collections.emptyMap();
        }

        List<String> alertas = new ArrayList<>();
        Map<String, Boolean> dominios = new LinkedHashMap<>();

        // 1. Caídas en los últimos 6 meses (P1)
        int numCaidas = obtenerEntero(respuestas, "P1", 0);
        boolean deficitCaidas = numCaidas > 0;
        dominios.put("caidas", deficitCaidas);
        if (deficitCaidas) {
            alertas.add(String.format("Historial de caídas: %d caída(s) en los últimos 6 meses", numCaidas));
        }

        // 2. Limitación Física y Funcional (P2 - P12)
        int p2CaminarCuadra = obtenerEntero(respuestas, "P2", 0);
        int p3SubirEscaleras = obtenerEntero(respuestas, "P3", 0);
        int p4Transporte = obtenerEntero(respuestas, "P4", 0);
        int p5Compras = obtenerEntero(respuestas, "P5", 0);
        int p6Comidas = obtenerEntero(respuestas, "P6", 0);
        int p7Hogar = obtenerEntero(respuestas, "P7", 0);
        int p8Medicamentos = obtenerEntero(respuestas, "P8", 0);
        int p9Dinero = obtenerEntero(respuestas, "P9", 0);
        int p10Cama = obtenerEntero(respuestas, "P10", 0);
        int p11Vestirse = obtenerEntero(respuestas, "P11", 0);
        int p12Bano = obtenerEntero(respuestas, "P12", 0);

        boolean dependenciaFuncional = (p4Transporte > 0 || p5Compras > 0 || p6Comidas > 0 || p7Hogar > 0 ||
                p8Medicamentos > 0 || p9Dinero > 0 || p10Cama > 0 || p11Vestirse > 0 || p12Bano > 0);
        boolean limitacionFisica = (p2CaminarCuadra > 0 || p3SubirEscaleras > 0);
        boolean deficitFuncional = dependenciaFuncional || limitacionFisica;
        dominios.put("funcional", deficitFuncional);
        if (dependenciaFuncional) {
            alertas.add("Dependencia en actividades cotidianas (AIVD/ABVD que requieren asistencia)");
        } else if (limitacionFisica) {
            alertas.add("Limitación de movilidad física (para caminar una cuadra o subir escaleras)");
        }

        // 3. Nutrición / Pérdida de peso reciente (P20_NUTRICION)
        int p20Nutricion = obtenerEntero(respuestas, "P20_NUTRICION", 0);
        boolean deficitNutricion = (p20Nutricion == 1 || p20Nutricion == 2 || p20Nutricion == 3);
        dominios.put("nutricion", deficitNutricion);
        if (p20Nutricion == 2) {
            alertas.add("Pérdida de peso involuntaria severa (> 3 kg en los últimos 3 meses)");
        } else if (p20Nutricion == 1) {
            alertas.add("Pérdida de peso involuntaria moderada (1 a 3 kg en los últimos 3 meses)");
        } else if (p20Nutricion == 3) {
            alertas.add("Pérdida de peso no cuantificada en los últimos 3 meses");
        }

        // 4. Marcha y Velocidad (P21_MARCHA en segundos para 4 metros)
        double tiempoMarcha = obtenerDouble(respuestas, "P21_MARCHA", 0.0);
        boolean deficitMarcha = tiempoMarcha >= 5.0;
        dominios.put("marcha", deficitMarcha);
        if (deficitMarcha) {
            alertas.add(String.format("Velocidad de marcha disminuida: %.2f seg en 4 metros (sugiere lentitud < 0.8 m/s)", tiempoMarcha));
        }

        // 5. Cognición - Mini-Cog (P22_PALABRAS + P22_RELOJ)
        int palabras = obtenerEntero(respuestas, "P22_PALABRAS", 0);
        int reloj = obtenerEntero(respuestas, "P22_RELOJ", 0);
        int puntajeMiniCog = Math.min(5, Math.max(0, palabras + reloj));
        boolean deficitCognitivo = puntajeMiniCog <= 2;
        dominios.put("cognitivo", deficitCognitivo);
        if (deficitCognitivo) {
            alertas.add(String.format("Tamizaje cognitivo Mini-Cog alterado (%d/5 pts): Sospecha de deterioro cognitivo", puntajeMiniCog));
        }

        // 6. Estado de Ánimo y Afectivo (GDS-5 y Ansiedad PROMIS)
        int p16_1 = obtenerEntero(respuestas, "P16_1", 0); // Satisfecho: 0=Sí, 1=No
        int p16_2 = obtenerEntero(respuestas, "P16_2", 0); // Aburre: 1=Sí, 0=No
        int p16_3 = obtenerEntero(respuestas, "P16_3", 0); // Desamparado: 1=Sí, 0=No
        int p16_4 = obtenerEntero(respuestas, "P16_4", 0); // Quedarse en casa: 1=Sí, 0=No
        int p16_5 = obtenerEntero(respuestas, "P16_5", 0); // Inútil: 1=Sí, 0=No
        int puntajeGds5 = p16_1 + p16_2 + p16_3 + p16_4 + p16_5;

        int p18_1 = obtenerEntero(respuestas, "P18_1", 1);
        int p18_2 = obtenerEntero(respuestas, "P18_2", 1);
        int p18_3 = obtenerEntero(respuestas, "P18_3", 1);
        int p18_4 = obtenerEntero(respuestas, "P18_4", 1);
        int puntajeAnsiedad = p18_1 + p18_2 + p18_3 + p18_4;

        boolean sospechaDepresion = puntajeGds5 >= 2;
        boolean sintomasAnsiedad = puntajeAnsiedad > 10;
        boolean deficitAfectivo = sospechaDepresion || sintomasAnsiedad;
        dominios.put("afectivo", deficitAfectivo);
        if (sospechaDepresion) {
            alertas.add(String.format("Sospecha de depresión en escala breve GDS-5 (%d/5 pts)", puntajeGds5));
        }
        if (sintomasAnsiedad) {
            alertas.add(String.format("Síntomas significativos de ansiedad en escala PROMIS (%d/20 pts)", puntajeAnsiedad));
        }

        // 7. Apoyo Social (MOS 8 ítems, 1=Nunca a 5=Todo el tiempo)
        double sumaApoyo = 0;
        for (int i = 1; i <= 8; i++) {
            sumaApoyo += obtenerEntero(respuestas, "P17_" + i, 4);
        }
        double puntajeApoyoSocial = Math.round((sumaApoyo / 8.0) * 10.0) / 10.0;
        boolean deficitApoyoSocial = puntajeApoyoSocial < 3.0 || sumaApoyo < 24;
        dominios.put("apoyo_social", deficitApoyoSocial);
        if (deficitApoyoSocial) {
            alertas.add(String.format("Red de apoyo social deficiente o frágil (Promedio %.1f/5)", puntajeApoyoSocial));
        }

        // 8. Sensorial (Vista P14 y Audición P15)
        int vista = obtenerEntero(respuestas, "P14", 0);
        int audicion = obtenerEntero(respuestas, "P15", 0);
        boolean deficitSensorial = vista >= 2 || audicion >= 2;
        dominios.put("sensorial", deficitSensorial);
        if (vista >= 2) {
            alertas.add("Déficit visual moderado a severo (regular, pésimo o ciego)");
        }
        if (audicion >= 2) {
            alertas.add("Déficit auditivo moderado a severo (regular, pésimo o sordo)");
        }

        // 9. Comorbilidades Médicas (P19_1 a P19_13)
        int totalComorbilidades = 0;
        int comorbilidadesInterferencia = 0;
        for (int i = 1; i <= 13; i++) {
            int padece = obtenerEntero(respuestas, "P19_" + i, 0);
            if (padece == 1) {
                totalComorbilidades++;
                int interferencia = obtenerEntero(respuestas, "P19_" + i + "_INT", 0);
                if (interferencia >= 2) { // 2=Algo, 3=Mucho
                    comorbilidadesInterferencia++;
                }
            }
        }
        boolean deficitComorbilidad = comorbilidadesInterferencia >= 2 || totalComorbilidades >= 3;
        dominios.put("comorbilidad", deficitComorbilidad);
        if (deficitComorbilidad) {
            alertas.add(String.format("Carga de comorbilidad relevante: %d afecciones crónicas (%d con interferencia funcional)",
                    totalComorbilidades, comorbilidadesInterferencia));
        }

        // Conteo total de dominios comprometidos
        int dominiosComprometidos = (int) dominios.values().stream().filter(Boolean::booleanValue).count();

        // Nivel de riesgo global CARG
        NivelRiesgoCarg nivelRiesgo;
        if (dominiosComprometidos <= 1) {
            nivelRiesgo = NivelRiesgoCarg.BAJO_RIESGO;
        } else if (dominiosComprometidos <= 3) {
            nivelRiesgo = NivelRiesgoCarg.RIESGO_MODERADO;
        } else {
            nivelRiesgo = NivelRiesgoCarg.ALTO_RIESGO;
        }

        return CalculoClinicoCarg.builder()
                .puntuacionTotal(dominiosComprometidos)
                .dominiosComprometidos(dominiosComprometidos)
                .nivelRiesgo(nivelRiesgo)
                .interpretacion(nivelRiesgo.getEtiqueta())
                .descripcion(nivelRiesgo.getRecomendacion())
                .numCaidas(numCaidas)
                .tiempoMarcha(tiempoMarcha)
                .puntajeMiniCog(puntajeMiniCog)
                .puntajeGds5(puntajeGds5)
                .puntajeApoyoSocial(puntajeApoyoSocial)
                .puntajeAnsiedad(puntajeAnsiedad)
                .numComorbilidades(totalComorbilidades)
                .alertas(alertas)
                .dominiosDetalle(dominios)
                .build();
    }

    private int obtenerEntero(Map<String, Number> map, String key, int def) {
        Number n = map.get(key);
        return n != null ? n.intValue() : def;
    }

    private double obtenerDouble(Map<String, Number> map, String key, double def) {
        Number n = map.get(key);
        return n != null ? n.doubleValue() : def;
    }
}
