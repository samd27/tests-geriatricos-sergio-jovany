package com.inger.geriatria.maltrato.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_maltrato", indexes = {
        @Index(name = "uq_test_maltrato_folio", columnList = "folio", unique = true),
        @Index(name = "idx_maltrato_paciente_eval", columnList = "uid_paciente, numero_evaluacion"),
        @Index(name = "idx_paciente_local_fecha", columnList = "id_paciente_local, fecha_creacion DESC"),
        @Index(name = "idx_uid_paciente_fecha", columnList = "uid_paciente, fecha_creacion DESC"),
        @Index(name = "idx_id_geriatra", columnList = "id_geriatra")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestMaltratoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", length = 32, unique = true)
    private String folio;

    @Column(name = "numero_evaluacion", nullable = false)
    @Builder.Default
    private Integer numeroEvaluacion = 1;

    @Column(name = "tipo_test", length = 30, nullable = false)
    @Builder.Default
    private String tipoTest = "MALTRATO_GERIATRICO";

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_paciente_local", nullable = false)
    private PacienteEntity paciente;

    @Column(name = "uid_paciente", length = 64, nullable = false)
    private String uidPaciente;

    @Column(name = "id_geriatra", length = 32, nullable = false)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDate fechaCreacion;

    @Column(name = "total_positivos", nullable = false)
    private int totalPositivos;

    @Column(name = "maltrato_detectado", nullable = false)
    private boolean maltratoDetectado;

    @Column(name = "maltrato_fisico", nullable = false)
    private boolean maltratoFisico;

    @Column(name = "maltrato_psicologico", nullable = false)
    private boolean maltratoPsicologico;

    @Column(name = "maltrato_negligencia", nullable = false)
    private boolean maltratoNegligencia;

    @Column(name = "maltrato_economico", nullable = false)
    private boolean maltratoEconomico;

    @Column(name = "maltrato_sexual", nullable = false)
    private boolean maltratoSexual;

    @Column(name = "categoria", length = 50, nullable = false)
    private String categoria;

    @Column(name = "interpretacion", length = 255, nullable = false)
    private String interpretacion;

    @Column(name = "descripcion", columnDefinition = "TEXT", nullable = false)
    private String descripcion;

    @Column(name = "observaciones", length = 255)
    private String observaciones;

    @Column(name = "respuestas_binarias", nullable = false)
    @Builder.Default
    private Long respuestasBinarias = 0L;

    @Column(name = "detalles_afectaciones", columnDefinition = "json")
    private String detallesAfectaciones;

    @Column(name = "notas_respuestas", columnDefinition = "json")
    private String notasRespuestas;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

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

