package com.inger.geriatria.braden.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_braden")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestBradenEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", length = 32, unique = true)
    private String folio;

    @Column(name = "numero_evaluacion", nullable = false)
    private Integer numeroEvaluacion;

    @Column(name = "tipo_test", nullable = false, length = 30)
    @Builder.Default
    private String tipoTest = "BRADEN";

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
    private int puntuacionTotal;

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

