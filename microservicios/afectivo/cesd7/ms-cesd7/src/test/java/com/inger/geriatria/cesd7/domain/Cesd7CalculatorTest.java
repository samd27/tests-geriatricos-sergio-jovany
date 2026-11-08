package com.inger.geriatria.cesd7.domain;

import com.inger.geriatria.cesd7.dto.request.RespuestaItemDTO;
import com.inger.geriatria.cesd7.dto.response.PreviewResponseDTO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class Cesd7CalculatorTest {

    private Cesd7Calculator calculator;

    @BeforeEach
    void setUp() {
        calculator = new Cesd7Calculator();
    }

    @Test
    @DisplayName("Puntaje 0: Todas las respuestas sanas (0 en directos, 3 en invertido 6) debe arrojar 0 puntos y NORMAL")
    void testCasoSanoMinimo() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (int i = 1; i <= 7; i++) {
            // En reactivo 6 (invertido), 3 = Todo el tiempo disfrutó de la vida (0 puntos depresión)
            int valor = (i == 6) ? 3 : 0;
            respuestas.add(new RespuestaItemDTO("ITEM_" + i, valor, null));
        }

        PreviewResponseDTO res = calculator.calcular(respuestas, null);

        assertEquals(0, res.resultado().puntuacionTotal());
        assertEquals("NORMAL", res.resultado().categoriaDepresion());
        assertTrue(res.interpretacion().contains("Sin presencia de síntomas depresivos"));
    }

    @Test
    @DisplayName("Punto de corte límite: 4 puntos debe ser NORMAL")
    void testCasoLimiteCuatroPuntos() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        // Ítems 1 a 4 con valor 1 (1 pt cada uno = 4 pts)
        // Ítem 5 con valor 0 (0 pts)
        // Ítem 6 con valor 3 (0 pts en invertido)
        // Ítem 7 con valor 0 (0 pts)
        respuestas.add(new RespuestaItemDTO("ITEM_1", 1, null));
        respuestas.add(new RespuestaItemDTO("ITEM_2", 1, null));
        respuestas.add(new RespuestaItemDTO("ITEM_3", 1, null));
        respuestas.add(new RespuestaItemDTO("ITEM_4", 1, null));
        respuestas.add(new RespuestaItemDTO("ITEM_5", 0, null));
        respuestas.add(new RespuestaItemDTO("ITEM_6", 3, null)); // invertido 3 -> 0 pts
        respuestas.add(new RespuestaItemDTO("ITEM_7", 0, null));

        PreviewResponseDTO res = calculator.calcular(respuestas, null);

        assertEquals(4, res.resultado().puntuacionTotal());
        assertEquals("NORMAL", res.resultado().categoriaDepresion());
    }

    @Test
    @DisplayName("Punto de corte umbral: 5 puntos debe clasificar como SINTOMAS_DEPRESIVOS")
    void testCasoUmbralCincoPuntos() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        // Ítems 1 a 5 con valor 1 (1 pt cada uno = 5 pts)
        // Ítem 6 con valor 3 (0 pts en invertido)
        // Ítem 7 con valor 0 (0 pts)
        for (int i = 1; i <= 5; i++) {
            respuestas.add(new RespuestaItemDTO("ITEM_" + i, 1, null));
        }
        respuestas.add(new RespuestaItemDTO("ITEM_6", 3, null));
        respuestas.add(new RespuestaItemDTO("ITEM_7", 0, null));

        PreviewResponseDTO res = calculator.calcular(respuestas, null);

        assertEquals(5, res.resultado().puntuacionTotal());
        assertEquals("SINTOMAS_DEPRESIVOS", res.resultado().categoriaDepresion());
        assertTrue(res.interpretacion().contains("Presencia de síntomas depresivos significativos"));
    }

    @Test
    @DisplayName("Inversión Ítem 6: Responder 0 (Rara vez disfrutó de la vida) debe sumar 3 puntos")
    void testInversionItem6() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        // Todos en 0
        for (int i = 1; i <= 7; i++) {
            respuestas.add(new RespuestaItemDTO("ITEM_" + i, 0, null));
        }
        // Ítems directos suman 0. Ítem 6 en valor 0 suma 3 - 0 = 3 pts.

        PreviewResponseDTO res = calculator.calcular(respuestas, null);

        assertEquals(3, res.resultado().puntuacionTotal());
        assertEquals(3, res.resultado().puntajesPorItem().get("ITEM_6"));
    }

    @Test
    @DisplayName("Puntuación máxima: 21 puntos (3 en directos, 0 en invertido 6) debe clasificar como SINTOMAS_DEPRESIVOS")
    void testPuntuacionMaxima() {
        List<RespuestaItemDTO> respuestas = new ArrayList<>();
        for (int i = 1; i <= 7; i++) {
            // En reactivo 6 (invertido), 0 = Rara vez disfrutó (3 puntos depresión)
            // En directos, 3 = Todo el tiempo (3 puntos depresión)
            int valor = (i == 6) ? 0 : 3;
            respuestas.add(new RespuestaItemDTO("ITEM_" + i, valor, null));
        }

        PreviewResponseDTO res = calculator.calcular(respuestas, "Observación de prueba");

        assertEquals(21, res.resultado().puntuacionTotal());
        assertEquals("SINTOMAS_DEPRESIVOS", res.resultado().categoriaDepresion());
        assertEquals("Observación de prueba", res.resultado().observaciones());
    }
}

