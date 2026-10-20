package com.inger.geriatria.barreras.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "test_barreras_entorno", indexes = {
        @Index(name = "idx_paciente_fecha", columnList = "id_paciente, fecha_creacion DESC")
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

    @Column(name = "tipo_test", length = 30, nullable = false)
    @Builder.Default
    private String tipoTest = "BARRERAS_ENTORNO";

    @Column(name = "id_paciente", length = 20, nullable = false)
    private String idPaciente;

    @Column(name = "id_geriatra", length = 20, nullable = false)
    private String idGeriatra;

    @Column(name = "fecha_creacion", nullable = false)
    private LocalDate fechaCreacion;

    @Column(name = "barreras_movilidad_domicilio", nullable = false)
    private boolean barrerasMovilidadDomicilio;

    @Column(name = "barreras_movilidad_exterior", nullable = false)
    private boolean barrerasMovilidadExterior;

    @Column(name = "barreras_movilidad_transporte", nullable = false)
    private boolean barrerasMovilidadTransporte;

    @Column(name = "barreras_actividad_fisica", length = 20, nullable = false)
    private String barrerasActividadFisica;

    @Column(name = "barreras_dispositivos_auxiliares", length = 20, nullable = false)
    private String barrerasDispositivosAuxiliares;

    @Column(name = "barreras_participacion_social", length = 20, nullable = false)
    private String barrerasParticipacionSocial;

    @Column(name = "otras_barreras", length = 255)
    private String otrasBarreras;

    @Column(name = "interpretacion", length = 255, nullable = false)
    private String interpretacion;

    @Column(name = "descripcion", columnDefinition = "TEXT", nullable = false)
    private String descripcion;

    @OneToMany(mappedBy = "test", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<RespuestaBarrerasEntity> respuestas = new ArrayList<>();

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
