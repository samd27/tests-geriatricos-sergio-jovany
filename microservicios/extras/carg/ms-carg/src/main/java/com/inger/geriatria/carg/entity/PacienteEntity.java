package com.inger.geriatria.carg.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "pacientes")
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

    @Column(name = "uid_paciente", nullable = false, unique = true, length = 64)
    private String uidPaciente;

    @Column(name = "nombre_completo", length = 150)
    private String nombreCompleto;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private LocalDateTime createdAt = LocalDateTime.now();
}
