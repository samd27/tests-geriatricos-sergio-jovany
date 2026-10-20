-- ==============================================================
-- Migración V1: Esquema para Evaluación de Barreras del Entorno
-- Estándar EC0964 - Instituto Nacional de Geriatría (INGER)
-- ==============================================================

CREATE TABLE IF NOT EXISTS test_barreras_entorno (
    id_test BIGINT AUTO_INCREMENT PRIMARY KEY,
    tipo_test VARCHAR(30) NOT NULL DEFAULT 'BARRERAS_ENTORNO',
    id_paciente VARCHAR(20) NOT NULL,
    id_geriatra VARCHAR(20) NOT NULL,
    fecha_creacion DATE NOT NULL,

    -- Calificación de Barreras Físicas y Movilidad
    barreras_movilidad_domicilio BOOLEAN NOT NULL DEFAULT FALSE,
    barreras_movilidad_exterior BOOLEAN NOT NULL DEFAULT FALSE,
    barreras_movilidad_transporte BOOLEAN NOT NULL DEFAULT FALSE,
    barreras_actividad_fisica VARCHAR(20) NOT NULL, -- PRESENCIA / AUSENCIA
    barreras_dispositivos_auxiliares VARCHAR(20) NOT NULL, -- PRESENCIA / AUSENCIA
    barreras_participacion_social VARCHAR(20) NOT NULL, -- PRESENCIA / AUSENCIA

    otras_barreras VARCHAR(255) NULL,
    interpretacion VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,

    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_paciente_fecha (id_paciente, fecha_creacion DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS respuesta_barreras_entorno (
    id_respuesta BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_test BIGINT NOT NULL,
    seccion VARCHAR(50) NOT NULL,
    valor TINYINT NOT NULL COMMENT '1 = Sí, 0 = No, -1 = No Aplica',
    nota VARCHAR(255) NULL,

    CONSTRAINT fk_respuesta_barreras_test
        FOREIGN KEY (id_test) REFERENCES test_barreras_entorno (id_test)
        ON DELETE CASCADE,
    INDEX idx_test_seccion (id_test, seccion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inbox_events (
    id_operacion VARCHAR(64) PRIMARY KEY,
    estado VARCHAR(20) NOT NULL DEFAULT 'received' COMMENT 'received, processing, done, failed',
    error TEXT NULL,
    id_test BIGINT NULL,
    payload JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_estado_updated (estado, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
