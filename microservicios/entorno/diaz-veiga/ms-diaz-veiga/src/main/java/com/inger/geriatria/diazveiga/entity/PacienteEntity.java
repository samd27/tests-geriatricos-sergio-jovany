package com.inger.geriatria.diazveiga.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "paciente", indexes = {
        @Index(name = "idx_uid_paciente", columnList = "uid_paciente", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PacienteEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_paciente_local")
    private Long idPacienteLocal;

    @Column(name = "uid_paciente", nullable = false, length = 64, unique = true)
    private String uidPaciente;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public PacienteEntity(String uidPaciente) {
        this.uidPaciente = uidPaciente;
    }
}

