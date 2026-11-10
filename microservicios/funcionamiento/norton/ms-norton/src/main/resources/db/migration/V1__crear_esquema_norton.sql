-- ========================================================
-- V1: Esquema Inicial para Escala de Norton (Riesgo de UPP - INGER Anexo 18)
-- ========================================================

-- 1. Tabla de pacientes locales con mapeo autonumérico a UID global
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
    folio VARCHAR(32) DEFAULT NULL,
    numero_evaluacion INT DEFAULT NULL,
    payload JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_estado_updated (estado, updated_at),
    INDEX idx_inbox_usuario (id_usuario),
    INDEX idx_inbox_paciente (id_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabla principal del test clínico Escala de Norton
CREATE TABLE IF NOT EXISTS test_norton (
    id_test BIGINT AUTO_INCREMENT PRIMARY KEY,
    folio VARCHAR(32) DEFAULT NULL COMMENT 'Folio clínico compuesto (ej. NORT-0001)',
    numero_evaluacion INT NOT NULL DEFAULT 1 COMMENT 'Número correlativo de evaluación del paciente (1, 2, 3...)',
    tipo_test VARCHAR(30) NOT NULL DEFAULT 'NORTON',
    id_paciente_local BIGINT NOT NULL,
    uid_paciente VARCHAR(64) NOT NULL,
    id_geriatra VARCHAR(32) NOT NULL,
    fecha_creacion DATE NOT NULL,

    -- Puntuación global y categorización diagnóstica INGER
    puntuacion_total TINYINT NOT NULL COMMENT 'Puntuación 5-20 puntos',
    nivel_riesgo VARCHAR(50) NOT NULL COMMENT 'ALTO_RIESGO, RIESGO_MODERADO, RIESGO_BAJO',
    edad_paciente INT DEFAULT NULL COMMENT 'Edad en años al momento de la evaluación',
    interpretacion VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    observaciones VARCHAR(255) DEFAULT NULL,

    -- Empaquetado compacto: 5 subescalas empaquetadas en máscara de bits (3 bits x 5 reactivos = 15 bits) y notas JSON opcionales
    respuestas_binarias BIGINT NOT NULL DEFAULT 0,
    notas_respuestas JSON DEFAULT NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    UNIQUE INDEX uq_test_norton_folio (folio),
    INDEX idx_norton_paciente_eval (uid_paciente, numero_evaluacion),
    INDEX idx_paciente_local_fecha (id_paciente_local, fecha_creacion DESC),
    INDEX idx_uid_paciente_fecha (uid_paciente, fecha_creacion DESC),
    INDEX idx_id_geriatra (id_geriatra),
    CONSTRAINT fk_test_norton_paciente FOREIGN KEY (id_paciente_local) REFERENCES paciente(id_paciente_local) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

