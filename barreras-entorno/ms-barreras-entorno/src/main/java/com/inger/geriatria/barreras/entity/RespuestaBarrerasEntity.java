package com.inger.geriatria.barreras.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "respuesta_barreras_entorno", indexes = {
        @Index(name = "idx_test_seccion", columnList = "id_test, seccion")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RespuestaBarrerasEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_respuesta")
    private Long idRespuesta;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_test", nullable = false)
    private TestBarrerasEntity test;

    @Column(name = "seccion", length = 50, nullable = false)
    private String seccion;

    @Column(name = "valor", columnDefinition = "TINYINT", nullable = false)
    private Integer valor;

    @Column(name = "nota", length = 255)
    private String nota;
}
