package com.inger.geriatria.gds15.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_gds15", indexes = {
        @Index(name = "idx_paciente_local_fecha", columnList = "id_paciente_local, fecha_creacion DESC"),
        @Index(name = "idx_uid_paciente_fecha", columnList = "uid_paciente, fecha_creacion DESC"),
        @Index(name = "idx_id_geriatra", columnList = "id_geriatra")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestGds15Entity {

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
    private String tipoTest = "GDS_15";

    @Column(name = "id_paciente_local", nullable = false)
    private Long idPacienteLocal;

    @Column(name = "uid_paciente", length = 64, nullable = false)
    private String uidPaciente;

    @Column(name = "id_geriatra", length = 32, nullable = false)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDate fechaCreacion;

    @Column(name = "puntuacion_total", nullable = false)
    private int puntuacionTotal;

    @Column(name = "categoria_depresion", length = 50, nullable = false)
    private String categoriaDepresion;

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

