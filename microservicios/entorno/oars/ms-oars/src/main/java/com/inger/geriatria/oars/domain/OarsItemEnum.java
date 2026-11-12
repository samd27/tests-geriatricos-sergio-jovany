package com.inger.geriatria.oars.domain;

import lombok.Getter;

import java.util.Arrays;
import java.util.Optional;

@Getter
public enum OarsItemEnum {
    ESTADO_CIVIL(0, "P1", "1. ¿Su estado civil es?", 4),
    VIVE_ESPOSO(1, "P2", "2. ¿Vive su esposo(a)?", 2),
    CON_QUIEN_VIVE(2, "P3", "3. ¿Con quién vive usted?", 9),
    NUM_PERSONAS_VIVE(3, "P4", "4. ¿Con cuántas personas vive?", 15),
    FRECUENCIA_VISITAS(4, "P5", "5. ¿En el último año, cuántas veces visitó a su familia, amigos...", 7),
    PERSONAS_CONOCE_VISITAR(5, "P6", "6. ¿A cuántas personas conoce lo suficientemente bien como para visitarles en casa?", 3),
    FRECUENCIA_LLAMADAS(6, "P7", "7. ¿En la última semana, cuántas veces habló por teléfono...", 4),
    TIEMPO_NO_CONVIVIENTES(7, "P8", "8. ¿Cuántas veces en la última semana pasó algún tiempo con alguien que no vive con usted...", 3),
    ALGUIEN_CONFIAR(8, "P9", "9. ¿Tiene alguien en quién confiar?", 1),
    SIENTE_SOLEDAD(9, "P10", "10. ¿Se encuentra solo(a) o se siente en soledad...", 2),
    VER_FAMILIARES_AMIGOS(10, "P11", "11. ¿Ve a sus familiares y amigos a menudo como quisiera...", 1),
    AYUDA_ENFERMEDAD(11, "P12", "12. Si alguna vez necesitase ayuda por encontrarse enfermo(a)...", 3),
    CONVIVENCIA_APOYO(12, "P13", "13. ¿Cómo considera la convivencia y apoyo de familiares y amigos?", 3);

    private final int bitOffset; // Índice del reactivo (0 a 12), cada uno usa 4 bits
    private final String codigo;
    private final String titulo;
    private final int valorMaximo;

    OarsItemEnum(int bitOffset, String codigo, String titulo, int valorMaximo) {
        this.bitOffset = bitOffset;
        this.codigo = codigo;
        this.titulo = titulo;
        this.valorMaximo = valorMaximo;
    }

    public static Optional<OarsItemEnum> fromCodigo(String codigo) {
        if (codigo == null || codigo.isBlank()) {
            return Optional.empty();
        }
        return Arrays.stream(values())
                .filter(i -> i.getCodigo().equalsIgnoreCase(codigo) || i.name().equalsIgnoreCase(codigo))
                .findFirst();
    }
}

