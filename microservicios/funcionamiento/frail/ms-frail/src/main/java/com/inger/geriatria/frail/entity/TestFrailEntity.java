package com.inger.geriatria.frail.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_frail")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestFrailEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", length = 32, unique = true)
    private String folio;

    @Column(name = "numero_evaluacion", nullable = false)
    private Integer numeroEvaluacion;

    @Column(name = "tipo_test", nullable = false, length = 30)
    private String tipoTest;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_paciente_local", nullable = false)
    private PacienteEntity pacienteLocal;

    @Column(name = "uid_paciente", nullable = false, length = 64)
    private String uidPaciente;

    @Column(name = "id_geriatra", nullable = false, length = 32)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDate fechaCreacion;

    @Column(name = "puntuacion_total", nullable = false)
    private Integer puntuacionTotal;

    @Column(name = "nivel_riesgo", nullable = false, length = 50)
    private String nivelRiesgo;

    @Column(name = "edad_paciente")
    private Integer edadPaciente;

    @Column(name = "interpretacion", nullable = false, length = 255)
    private String interpretacion;

    @Column(name = "descripcion", nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "observaciones", length = 255)
    private String observaciones;

    @Column(name = "respuestas_binarias", nullable = false)
    private Long respuestasBinarias;

    @Column(name = "notas_respuestas", columnDefinition = "JSON")
    private String notasRespuestas;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.tipoTest == null) {
            this.tipoTest = "FRAIL";
        }
        if (this.respuestasBinarias == null) {
            this.respuestasBinarias = 0L;
        }
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}

