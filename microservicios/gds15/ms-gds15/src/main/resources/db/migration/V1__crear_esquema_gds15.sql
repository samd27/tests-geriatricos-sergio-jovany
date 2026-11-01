-- ========================================================
-- V1: Esquema Inicial para Escala Geriatrica de Depresion (GDS-15)
-- ========================================================

-- 1. Tabla de pacientes locales con mapeo autonumerico a UID global
CREATE TABLE IF NOT EXISTS paciente (
    id_paciente_local BIGINT AUTO_INCREMENT PRIMARY KEY,
    uid_paciente VARCHAR(64) NOT NULL UNIQUE,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_uid_paciente (uid_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Tabla de eventos inbox para procesamiento asincrono e idempotencia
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

-- 3. Tabla principal del test clinico GDS-15
CREATE TABLE IF NOT EXISTS test_gds15 (
    id_test BIGINT AUTO_INCREMENT PRIMARY KEY,
    tipo_test VARCHAR(30) NOT NULL DEFAULT 'GDS_15',
    id_paciente_local BIGINT NOT NULL,
    uid_paciente VARCHAR(64) NOT NULL,
    id_geriatra VARCHAR(32) NOT NULL,
    fecha_creacion DATE NOT NULL,

    -- Puntuacion global y categorizacion diagnostica INGER
    puntuacion_total TINYINT NOT NULL COMMENT 'Total 0-15 puntos',
    categoria_depresion VARCHAR(50) NOT NULL COMMENT 'NORMAL, SINTOMAS_DEPRESIVOS',
    interpretacion VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    observaciones VARCHAR(255) DEFAULT NULL,

    -- Optimizacion compacta: mascara de 15 bits para respuestas Si/No y notas opcionales
    respuestas_binarias BIGINT NOT NULL DEFAULT 0,
    notas_respuestas JSON DEFAULT NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_paciente_local_fecha (id_paciente_local, fecha_creacion DESC),
    INDEX idx_uid_paciente_fecha (uid_paciente, fecha_creacion DESC),
    INDEX idx_id_geriatra (id_geriatra),
    CONSTRAINT fk_test_gds15_paciente FOREIGN KEY (id_paciente_local) REFERENCES paciente(id_paciente_local) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

