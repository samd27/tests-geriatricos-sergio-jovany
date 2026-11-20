-- ==============================================================================
-- Migración V1: Esquema Relacional de la Evaluación Geriátrica Práctica (CARG)
-- Alineado con estándares OWASP, trazabilidad clínica, folio correlativo y multi-tenant
-- ==============================================================================

CREATE TABLE IF NOT EXISTS pacientes (
    id_paciente_local BIGINT AUTO_INCREMENT PRIMARY KEY,
    uid_paciente VARCHAR(64) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_pacientes_uid (uid_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS test_carg (
    id_test BIGINT AUTO_INCREMENT PRIMARY KEY,
    folio VARCHAR(32) NOT NULL,
    numero_evaluacion INT NOT NULL DEFAULT 1,
    uid_paciente VARCHAR(64) NOT NULL,
    id_geriatra VARCHAR(64) NOT NULL,
    fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    edad INT,
    puntuacion_total INT NOT NULL,
    dominios_comprometidos INT NOT NULL DEFAULT 0,
    nivel_riesgo VARCHAR(32) NOT NULL,
    interpretacion VARCHAR(255) NOT NULL,
    descripcion TEXT,
    num_caidas INT DEFAULT 0,
    tiempo_marcha DOUBLE DEFAULT 0.0,
    puntaje_minicog INT DEFAULT 0,
    puntaje_gds5 INT DEFAULT 0,
    puntaje_apoyo_social DOUBLE DEFAULT 0.0,
    puntaje_ansiedad INT DEFAULT 0,
    num_comorbilidades INT DEFAULT 0,
    respuestas_json LONGTEXT NOT NULL,
    observaciones TEXT,
    CONSTRAINT uq_test_carg_folio UNIQUE (folio),
    INDEX idx_test_carg_paciente (uid_paciente),
    INDEX idx_test_carg_paciente_eval (uid_paciente, numero_evaluacion),
    INDEX idx_test_carg_fecha (fecha_creacion)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inbox_events (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    operation_id VARCHAR(64) NOT NULL,
    uid_paciente VARCHAR(64) NOT NULL,
    id_geriatra VARCHAR(64) NOT NULL,
    payload_json LONGTEXT NOT NULL,
    status VARCHAR(20) NOT NULL,
    id_test BIGINT,
    folio VARCHAR(32),
    numero_evaluacion INT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uq_inbox_operation_id UNIQUE (operation_id),
    INDEX idx_inbox_status (status),
    INDEX idx_inbox_paciente (uid_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
