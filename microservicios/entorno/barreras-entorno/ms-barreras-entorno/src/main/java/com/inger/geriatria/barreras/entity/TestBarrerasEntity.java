package com.inger.geriatria.barreras.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "test_barreras_entorno", indexes = {
        @Index(name = "idx_paciente_local_fecha", columnList = "id_paciente_local, fecha_creacion DESC"),
        @Index(name = "idx_uid_paciente_fecha", columnList = "uid_paciente, fecha_creacion DESC")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TestBarrerasEntity {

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
    private String tipoTest = "BARRERAS_ENTORNO";

    @Column(name = "id_paciente_local", nullable = false)
    private Long idPacienteLocal;

    @Column(name = "uid_paciente", length = 64, nullable = false)
    private String uidPaciente;

    @Column(name = "id_geriatra", length = 32, nullable = false)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDate fechaCreacion;

    /**
     * Máscara de bits de 64 bits con las 47 respuestas individuales (0 = No, 1 = Sí).
     * Los bits corresponden al ordinal de SeccionEnum.
     */
    @Column(name = "respuestas_binarias", nullable = false)
    @Builder.Default
    private Long respuestasBinarias = 0L;

    /**
     * Mapeo JSON opcional de notas clínicas por pregunta { "SECCION_ID": "texto de la nota" }.
     * Solo almacena las preguntas que tengan notas para optimizar espacio en una sola tabla.
     */
    @Column(name = "notas_respuestas", columnDefinition = "json")
    private String notasRespuestas;

    // Resultados calculados de barreras físicas y movilidad (0 o 1)
    @Column(name = "barreras_movilidad_domicilio", nullable = false)
    private boolean barrerasMovilidadDomicilio;

    @Column(name = "barreras_movilidad_exterior", nullable = false)
    private boolean barrerasMovilidadExterior;

    @Column(name = "barreras_movilidad_transporte", nullable = false)
    private boolean barrerasMovilidadTransporte;

    @Column(name = "barreras_actividad_fisica", nullable = false)
    private boolean barrerasActividadFisica;

    @Column(name = "barreras_dispositivos_auxiliares", nullable = false)
    private boolean barrerasDispositivosAuxiliares;

    @Column(name = "barreras_participacion_social", nullable = false)
    private boolean barrerasParticipacionSocial;

    @Column(name = "otras_barreras", length = 255)
    private String otrasBarreras;

    @Column(name = "interpretacion", length = 255, nullable = false)
    private String interpretacion;

    @Column(name = "descripcion", columnDefinition = "TEXT", nullable = false)
    private String descripcion;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Métodos de compatibilidad con código existente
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
