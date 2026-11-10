-- ========================================================
-- V1: Esquema Inicial para Escala Geriatrica de Maltrato (EGM)
-- Guía de Instrumentos de Evaluación Geriátrica Integral - INGER
-- ========================================================

-- 1. Tabla de pacientes locales con mapeo a UID global
CREATE TABLE IF NOT EXISTS paciente (
    id_paciente_local BIGINT AUTO_INCREMENT PRIMARY KEY,
    uid_paciente VARCHAR(64) NOT NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_uid_paciente (uid_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabla de eventos inbox para procesamiento asíncrono e idempotencia
CREATE TABLE IF NOT EXISTS inbox_events (
    id_operacion VARCHAR(64) PRIMARY KEY,
    id_usuario VARCHAR(50),
    id_paciente VARCHAR(64),
    estado VARCHAR(20) NOT NULL DEFAULT 'received',
    error TEXT,
    id_test BIGINT,
    payload JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_estado_updated (estado, updated_at),
    INDEX idx_inbox_usuario (id_usuario),
    INDEX idx_inbox_paciente (id_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabla principal del test clínico de Maltrato Geriátrico
CREATE TABLE IF NOT EXISTS test_maltrato (
    id_test BIGINT AUTO_INCREMENT PRIMARY KEY,
    tipo_test VARCHAR(30) NOT NULL DEFAULT 'MALTRATO_GERIATRICO',
    id_paciente_local BIGINT NOT NULL,
    uid_paciente VARCHAR(64) NOT NULL,
    id_geriatra VARCHAR(32) NOT NULL,
    fecha_creacion DATE NOT NULL,

    -- Indicadores de tamizaje y dominios clínicos
    total_positivos TINYINT NOT NULL COMMENT 'Número de reactivos afirmativos (0 a 22)',
    maltrato_detectado BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'true si total_positivos > 0',
    maltrato_fisico BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Reactivos 1 al 5',
    maltrato_psicologico BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Reactivos 6 al 11',
    maltrato_negligencia BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Reactivos 12 al 15',
    maltrato_economico BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Reactivos 16 al 20',
    maltrato_sexual BOOLEAN NOT NULL DEFAULT FALSE COMMENT 'Reactivos 21 y 22',

    categoria VARCHAR(50) NOT NULL COMMENT 'SIN_MALTRATO, PROBABLE_MALTRATO',
    interpretacion VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    observaciones VARCHAR(255) DEFAULT NULL,

    -- Almacenamiento eficiente de respuestas
    respuestas_binarias BIGINT NOT NULL DEFAULT 0 COMMENT 'Mascara de bits para los 22 reactivos (0=No, 1=Si)',
    detalles_afectaciones JSON DEFAULT NULL COMMENT 'Mapeo JSON de { reactivo: { frecuencia, anios, parentesco, sexoAgresor } }',
    notas_respuestas JSON DEFAULT NULL COMMENT 'Notas clinicas opcionales',

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_paciente_local_fecha (id_paciente_local, fecha_creacion DESC),
    INDEX idx_uid_paciente_fecha (uid_paciente, fecha_creacion DESC),
    INDEX idx_id_geriatra (id_geriatra),
    CONSTRAINT fk_test_maltrato_paciente FOREIGN KEY (id_paciente_local) REFERENCES paciente(id_paciente_local) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

