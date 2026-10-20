package com.inger.geriatria.barreras.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "inbox_events", indexes = {
        @Index(name = "idx_estado_updated", columnList = "estado, updated_at")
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

    @Column(name = "estado", length = 20, nullable = false)
    @Builder.Default
    private String estado = "received";

    @Column(name = "error", columnDefinition = "TEXT")
    private String error;

    @Column(name = "id_test")
    private Long idTest;

    @Column(name = "payload", columnDefinition = "JSON", nullable = false)
    private String payload;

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
