package com.inger.geriatria.barreras.domain;

import com.inger.geriatria.barreras.dto.request.RespuestaItemDTO;
import com.inger.geriatria.barreras.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class BarrerasCalculatorTest {

    private BarrerasCalculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new BarrerasCalculator();
    }

    @Test
    @DisplayName("Cálculo ideal: todas las respuestas favorables resultan en ausencia de barreras")
    void testCalculoIdealSinBarreras() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        // Domicilio favorable
        respuestas.add(new RespuestaItemDTO("DOM_ESPACIO_SUFICIENTE", 1, ""));
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_ADAPTADA", 1, ""));
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_IDONEA", 1, ""));

        // Exterior favorable
        respuestas.add(new RespuestaItemDTO("EXT_TRASLADO_SIN_PROBLEMAS", 1, ""));
        respuestas.add(new RespuestaItemDTO("EXT_PEATONES_LIBRE", 1, ""));
        respuestas.add(new RespuestaItemDTO("EXT_ACERAS_MANTENIMIENTO", 1, ""));
        respuestas.add(new RespuestaItemDTO("EXT_ACERAS_LIBRES", 1, ""));
        respuestas.add(new RespuestaItemDTO("EXT_TRANSITO_RESPETO", 1, ""));
        respuestas.add(new RespuestaItemDTO("EXT_EDIFICIOS_ACCESIBLES", 1, ""));

        // Transporte favorable
        respuestas.add(new RespuestaItemDTO("TRA_PRECIO_ACCESIBLE", 1, ""));
        respuestas.add(new RespuestaItemDTO("TRA_CONFIABLE_FRECUENTE", 1, ""));
        respuestas.add(new RespuestaItemDTO("TRA_RUTAS_ADECUADAS", 1, ""));
        respuestas.add(new RespuestaItemDTO("TRA_VEHICULOS_ACCESIBLES", 1, ""));
        respuestas.add(new RespuestaItemDTO("TRA_PARADAS_ADECUADAS", 1, ""));
        respuestas.add(new RespuestaItemDTO("TRA_CONDUCTOR_ACTITUD", 1, ""));
        respuestas.add(new RespuestaItemDTO("TRA_CAMINOS_ESTADO", 1, ""));

        // Actividad física favorable
        respuestas.add(new RespuestaItemDTO("ACT_COMUNIDAD_PROMUEVE", 1, ""));
        respuestas.add(new RespuestaItemDTO("ACT_INSTALACIONES_ADECUADAS", 1, ""));
        respuestas.add(new RespuestaItemDTO("ACT_COMUNIDAD_SEGURA", 1, ""));
        respuestas.add(new RespuestaItemDTO("ACT_FLUJO_VEHICULAR", 1, ""));
        respuestas.add(new RespuestaItemDTO("ACT_SABE_INICIAR", 1, ""));
        respuestas.add(new RespuestaItemDTO("ACT_TIEMPO", 1, ""));

        // Dispositivos auxiliares (no requiere o dispone de ellos)
        respuestas.add(new RespuestaItemDTO("AUX_PRESCRIPCION", 0, ""));
        respuestas.add(new RespuestaItemDTO("AUX_REQUIERE", 0, ""));

        // Social favorable
        respuestas.add(new RespuestaItemDTO("SOC_LUGARES_ENCUENTRO", 1, ""));
        respuestas.add(new RespuestaItemDTO("SOC_ACTIVIDADES_COMUNIDAD", 1, ""));
        respuestas.add(new RespuestaItemDTO("SOC_PRECIO_PROBLEMA", 0, ""));
        respuestas.add(new RespuestaItemDTO("SOC_UBICACION_CONVENIENTE", 1, ""));
        respuestas.add(new RespuestaItemDTO("SOC_HORARIO_CONVENIENTE", 1, ""));

        PreviewResponseDTO preview = calculator.calcular(respuestas, null);

        assertNotNull(preview);
        assertFalse(preview.resultado().barrerasMovilidadDomicilio());
        assertFalse(preview.resultado().barrerasMovilidadExterior());
        assertFalse(preview.resultado().barrerasMovilidadTransporte());
        assertEquals("AUSENCIA", preview.resultado().barrerasActividadFisica());
        assertEquals("AUSENCIA", preview.resultado().barrerasDispositivosAuxiliares());
        assertEquals("AUSENCIA", preview.resultado().barrerasParticipacionSocial());
        assertEquals("Ausencia de barreras significativas en el entorno fisico", preview.interpretacion());
    }

    @Test
    @DisplayName("Detección de barreras en domicilio y dispositivos auxiliares")
    void testDeteccionBarrerasCriticas() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        // Vivienda no idónea
        respuestas.add(new RespuestaItemDTO("DOM_ESPACIO_SUFICIENTE", 1, ""));
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_ADAPTADA", 0, ""));
        respuestas.add(new RespuestaItemDTO("DOM_VIVIENDA_IDONEA", 0, ""));
        respuestas.add(new RespuestaItemDTO("DOM_EQUIPAMIENTO_DISP", 0, ""));
        respuestas.add(new RespuestaItemDTO("DOM_POSIBILIDAD_CAMBIO", 0, ""));

        // Requiere dispositivo pero no dispone de él
        respuestas.add(new RespuestaItemDTO("AUX_PRESCRIPCION", 1, "Bastón"));
        respuestas.add(new RespuestaItemDTO("AUX_REQUIERE", 1, ""));
        respuestas.add(new RespuestaItemDTO("AUX_DISPONE", 0, ""));

        PreviewResponseDTO preview = calculator.calcular(respuestas, "Piso resbaladizo");

        assertTrue(preview.resultado().barrerasMovilidadDomicilio());
        assertEquals("PRESENCIA", preview.resultado().barrerasDispositivosAuxiliares());
        assertEquals("Piso resbaladizo", preview.resultado().otrasBarreras());
        assertTrue(preview.interpretacion().contains("Presencia de barreras"));
    }
}
