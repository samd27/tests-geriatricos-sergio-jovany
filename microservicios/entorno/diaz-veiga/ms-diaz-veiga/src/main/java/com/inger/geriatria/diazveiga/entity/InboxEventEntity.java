package com.inger.geriatria.diazveiga.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "inbox_events", indexes = {
        @Index(name = "idx_estado_updated", columnList = "estado, updated_at"),
        @Index(name = "idx_inbox_usuario", columnList = "id_usuario"),
        @Index(name = "idx_inbox_paciente", columnList = "id_paciente")
})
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
    @Builder.Default
    private String estado = "received";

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

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}

