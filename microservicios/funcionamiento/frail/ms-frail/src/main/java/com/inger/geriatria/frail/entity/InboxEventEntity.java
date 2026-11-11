package com.inger.geriatria.frail.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "inbox_events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class InboxEventEntity {

    @Id
    @Column(name = "id_operacion", length = 64)
    private String idOperacion;

    @Column(name = "id_usuario", length = 50)
    private String idUsuario;

    @Column(name = "id_paciente", length = 64)
    private String idPaciente;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado;

    @Column(name = "error", columnDefinition = "TEXT")
    private String error;

    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "folio", length = 32)
    private String folio;

    @Column(name = "numero_evaluacion")
    private Integer numeroEvaluacion;

    @Column(name = "payload", nullable = false, columnDefinition = "JSON")
    private String payload;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
        if (this.estado == null) {
            this.estado = "received";
        }
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}

