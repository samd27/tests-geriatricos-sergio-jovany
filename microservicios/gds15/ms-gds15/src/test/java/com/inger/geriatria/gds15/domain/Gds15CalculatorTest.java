package com.inger.geriatria.gds15.domain;

import com.inger.geriatria.gds15.dto.request.RespuestaItemDTO;
import com.inger.geriatria.gds15.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class Gds15CalculatorTest {

    private final Gds15Calculator calculator = new Gds15Calculator();

    @Test
    @DisplayName("Debe clasificar como NORMAL (0 puntos) cuando todas las respuestas son no depresivas")
    void testEstadoAfectivoNormalCeroPuntos() {
        // En GDS-15:
        // Ítems invertidos (1, 5, 7, 11, 13) con Sí (1) dan 0 puntos
        // Ítems directos (2, 3, 4, 6, 8, 9, 10, 12, 14, 15) con No (0) dan 0 puntos
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            int valor = item.isInvertida() ? 1 : 0;
            respuestas.add(new RespuestaItemDTO(item.name(), valor, null));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, "Paciente asintomático");

        assertEquals(0, preview.resultado().puntuacionTotal());
        assertEquals("NORMAL", preview.resultado().categoriaDepresion());
        assertTrue(preview.interpretacion().contains("normal"));
    }

    @Test
    @DisplayName("Debe clasificar como NORMAL en el punto de corte superior (4 puntos)")
    void testPuntoCorteNormalCuatroPuntos() {
        // Generar 4 puntos de depresión y 11 puntos no depresivos
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        int puntosGenerados = 0;

        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            int valor;
            if (puntosGenerados < 4 && !item.isInvertida()) {
                valor = 1; // Sí aporta 1 punto en directos
                puntosGenerados++;
            } else {
                valor = item.isInvertida() ? 1 : 0; // No aporta puntos
            }
            respuestas.add(new RespuestaItemDTO(item.name(), valor, null));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, null);

        assertEquals(4, preview.resultado().puntuacionTotal());
        assertEquals("NORMAL", preview.resultado().categoriaDepresion());
    }

    @Test
    @DisplayName("Debe clasificar como SINTOMAS_DEPRESIVOS en el umbral clínico (5 puntos)")
    void testUmbralSintomasDepresivosCincoPuntos() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        int puntosGenerados = 0;

        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            int valor;
            if (puntosGenerados < 5 && !item.isInvertida()) {
                valor = 1; // Sí aporta 1 punto
                puntosGenerados++;
            } else {
                valor = item.isInvertida() ? 1 : 0; // No aporta puntos
            }
            respuestas.add(new RespuestaItemDTO(item.name(), valor, null));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, null);

        assertEquals(5, preview.resultado().puntuacionTotal());
        assertEquals("SINTOMAS_DEPRESIVOS", preview.resultado().categoriaDepresion());
        assertTrue(preview.interpretacion().contains("síntomas depresivos") || preview.interpretacion().contains("sintomas depresivos"));
    }

    @Test
    @DisplayName("Debe clasificar como SINTOMAS_DEPRESIVOS con puntuación máxima (15 puntos)")
    void testPuntuacionMaximaQuincePuntos() {
        // En GDS-15:
        // Ítems invertidos (1, 5, 7, 11, 13) con No (0) dan 1 punto
        // Ítems directos (2, 3, 4, 6, 8, 9, 10, 12, 14, 15) con Sí (1) dan 1 punto
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            int valor = item.isInvertida() ? 0 : 1;
            respuestas.add(new RespuestaItemDTO(item.name(), valor, null));
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, "Depresión severa");

        assertEquals(15, preview.resultado().puntuacionTotal());
        assertEquals("SINTOMAS_DEPRESIVOS", preview.resultado().categoriaDepresion());
    }

    @Test
    @DisplayName("Debe computar correctamente los 5 reactivos con puntuación invertida")
    void testCalculoReactivosInvertidos() {
        // Comprobar que responder 'No' a los ítems 1, 5, 7, 11 y 13 suma exactamente 5 puntos
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (Gds15ItemEnum item : Gds15ItemEnum.values()) {
            if (item.isInvertida()) {
                respuestas.add(new RespuestaItemDTO(item.name(), 0, "Respondió No")); // 1 pt cada uno
            } else {
                respuestas.add(new RespuestaItemDTO(item.name(), 0, "Respondió No")); // 0 pts cada uno
            }
        }

        PreviewResponseDTO preview = calculator.calcular(respuestas, null);

        assertEquals(5, preview.resultado().puntuacionTotal());
        assertEquals("SINTOMAS_DEPRESIVOS", preview.resultado().categoriaDepresion());
    }
}

