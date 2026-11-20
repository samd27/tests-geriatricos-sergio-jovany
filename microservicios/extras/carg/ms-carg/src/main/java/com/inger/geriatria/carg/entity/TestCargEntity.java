package com.inger.geriatria.carg.entity;

import com.inger.geriatria.carg.domain.NivelRiesgoCarg;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "test_carg")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestCargEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", nullable = false, unique = true, length = 32)
    private String folio;

    @Column(name = "numero_evaluacion", nullable = false)
    @Builder.Default
    private Integer numeroEvaluacion = 1;

    @Column(name = "uid_paciente", nullable = false, length = 64)
    private String uidPaciente;

    @Column(name = "id_geriatra", nullable = false, length = 64)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    @Builder.Default
    private LocalDateTime fechaCreacion = LocalDateTime.now();

    @Column(name = "edad")
    private Integer edad;

    @Column(name = "puntuacion_total", nullable = false)
    private Integer puntuacionTotal;

    @Column(name = "dominios_comprometidos", nullable = false)
    private Integer dominiosComprometidos;

    @Enumerated(EnumType.STRING)
    @Column(name = "nivel_riesgo", nullable = false, length = 32)
    private NivelRiesgoCarg nivelRiesgo;

    @Column(name = "interpretacion", nullable = false, length = 255)
    private String interpretacion;

    @Column(name = "descripcion", columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "num_caidas")
    @Builder.Default
    private Integer numCaidas = 0;

    @Column(name = "tiempo_marcha")
    @Builder.Default
    private Double tiempoMarcha = 0.0;

    @Column(name = "puntaje_minicog")
    @Builder.Default
    private Integer puntajeMiniCog = 0;

    @Column(name = "puntaje_gds5")
    @Builder.Default
    private Integer puntajeGds5 = 0;

    @Column(name = "puntaje_apoyo_social")
    @Builder.Default
    private Double puntajeApoyoSocial = 0.0;

    @Column(name = "puntaje_ansiedad")
    @Builder.Default
    private Integer puntajeAnsiedad = 0;

    @Column(name = "num_comorbilidades")
    @Builder.Default
    private Integer numComorbilidades = 0;

    @Column(name = "respuestas_json", nullable = false, columnDefinition = "LONGTEXT")
    private String respuestasJson;

    @Column(name = "observaciones", columnDefinition = "TEXT")
    private String observaciones;
}
