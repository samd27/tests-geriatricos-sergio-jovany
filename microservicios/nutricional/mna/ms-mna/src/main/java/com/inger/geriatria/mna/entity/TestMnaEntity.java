package com.inger.geriatria.mna.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_mna", indexes = {
        @Index(name = "idx_paciente_local_fecha", columnList = "id_paciente_local, fecha_creacion DESC"),
        @Index(name = "idx_uid_paciente_fecha", columnList = "uid_paciente, fecha_creacion DESC"),
        @Index(name = "idx_id_geriatra", columnList = "id_geriatra")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestMnaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", length = 32, unique = true)
    private String folio;

    @Column(name = "numero_evaluacion", nullable = false)
    private Integer numeroEvaluacion;

    @Column(name = "tipo_test", length = 30, nullable = false)
    @Builder.Default
    private String tipoTest = "MNA_SF";

    @Column(name = "id_paciente_local", nullable = false)
    private Long idPacienteLocal;

    @Column(name = "uid_paciente", length = 64, nullable = false)
    private String uidPaciente;

    @Column(name = "id_geriatra", length = 32, nullable = false)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDate fechaCreacion;

    @Column(name = "puntaje_a", nullable = false)
    private int puntajeA;

    @Column(name = "puntaje_b", nullable = false)
    private int puntajeB;

    @Column(name = "puntaje_c", nullable = false)
    private int puntajeC;

    @Column(name = "puntaje_d", nullable = false)
    private int puntajeD;

    @Column(name = "puntaje_e", nullable = false)
    private int puntajeE;

    @Column(name = "tipo_f", length = 20, nullable = false)
    private String tipoF;

    @Column(name = "puntaje_f", nullable = false)
    private int puntajeF;

    @Column(name = "peso_kg")
    private Double pesoKg;

    @Column(name = "talla_m")
    private Double tallaM;

    @Column(name = "imc")
    private Double imc;

    @Column(name = "circunferencia_pantorrilla_cm")
    private Double circunferenciaPantorrillaCm;

    @Column(name = "puntuacion_total", nullable = false)
    private int puntuacionTotal;

    @Column(name = "categoria_nutricional", length = 50, nullable = false)
    private String categoriaNutricional;

    @Column(name = "interpretacion", length = 255, nullable = false)
    private String interpretacion;

    @Column(name = "descripcion", columnDefinition = "TEXT", nullable = false)
    private String descripcion;

    @Column(name = "observaciones", length = 255)
    private String observaciones;

    @Column(name = "respuestas_binarias", nullable = false)
    @Builder.Default
    private Long respuestasBinarias = 0L;

    @Column(name = "notas_respuestas", columnDefinition = "json")
    private String notasRespuestas;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public String getIdPaciente() {
        return this.uidPaciente;
    }

    public void setIdPaciente(String idPaciente) {
        this.uidPaciente = idPaciente;
    }

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}

