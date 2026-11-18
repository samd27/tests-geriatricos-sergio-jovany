package com.inger.geriatria.diazveiga.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_diaz_veiga", indexes = {
        @Index(name = "uq_test_diaz_veiga_folio", columnList = "folio", unique = true),
        @Index(name = "idx_dv_paciente_eval", columnList = "uid_paciente, numero_evaluacion"),
        @Index(name = "idx_paciente_local_fecha", columnList = "id_paciente_local, fecha_creacion"),
        @Index(name = "idx_uid_paciente_fecha", columnList = "uid_paciente, fecha_creacion"),
        @Index(name = "idx_id_geriatra", columnList = "id_geriatra")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestDiazVeigaEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", length = 32, unique = true)
    private String folio;

    @Column(name = "numero_evaluacion", nullable = false)
    @Builder.Default
    private Integer numeroEvaluacion = 1;

    @Column(name = "tipo_test", nullable = false, length = 30)
    @Builder.Default
    private String tipoTest = "DIAZ_VEIGA";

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

    @Column(name = "nivel_recursos", nullable = false, length = 50)
    private String nivelRecursos;

    @Column(name = "edad_paciente")
    private Integer edadPaciente;

    @Column(name = "interpretacion", nullable = false, length = 255)
    private String interpretacion;

    @Column(name = "descripcion", nullable = false, columnDefinition = "TEXT")
    private String descripcion;

    @Column(name = "observaciones", length = 255)
    private String observaciones;

    @Column(name = "respuestas_binarias", nullable = false)
    @Builder.Default
    private Long respuestasBinarias = 0L;

    @Column(name = "notas_respuestas", columnDefinition = "JSON")
    private String notasRespuestas;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}

