-- ========================================================
-- V1: Esquema Inicial para Mini-Evaluación Nutricional (MNA-SF)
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
    payload JSON NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_estado_updated (estado, updated_at),
    INDEX idx_inbox_usuario (id_usuario),
    INDEX idx_inbox_paciente (id_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Tabla principal del test clínico MNA-SF
CREATE TABLE IF NOT EXISTS test_mna (
    id_test BIGINT AUTO_INCREMENT PRIMARY KEY,
    tipo_test VARCHAR(30) NOT NULL DEFAULT 'MNA_SF',
    id_paciente_local BIGINT NOT NULL,
    uid_paciente VARCHAR(64) NOT NULL,
    id_geriatra VARCHAR(32) NOT NULL,
    fecha_creacion DATE NOT NULL,

    -- Calificaciones individuales de cada ítem clínico
    puntaje_a TINYINT NOT NULL COMMENT 'Apetito e ingesta (0-2)',
    puntaje_b TINYINT NOT NULL COMMENT 'Perdida de peso reciente (0-3)',
    puntaje_c TINYINT NOT NULL COMMENT 'Movilidad (0-2)',
    puntaje_d TINYINT NOT NULL COMMENT 'Enfermedad aguda o estres (0 o 2)',
    puntaje_e TINYINT NOT NULL COMMENT 'Problemas neuropsicologicos (0-2)',

    -- Apartado Antropométrico F1 (IMC) o F2 (Pantorrilla)
    tipo_f VARCHAR(20) NOT NULL COMMENT 'F1_IMC o F2_PANTORRILLA',
    puntaje_f TINYINT NOT NULL COMMENT 'Puntuacion antropometrica (0-3)',
    peso_kg DECIMAL(5,2) DEFAULT NULL,
    talla_m DECIMAL(4,2) DEFAULT NULL,
    imc DECIMAL(4,2) DEFAULT NULL,
    circunferencia_pantorrilla_cm DECIMAL(4,1) DEFAULT NULL,

    -- Puntuación global y categorización diagnóstica INGER
    puntuacion_total TINYINT NOT NULL COMMENT 'Total 0-14 puntos',
    categoria_nutricional VARCHAR(50) NOT NULL COMMENT 'NORMAL, RIESGO_DESNUTRICION, DESNUTRICION',
    interpretacion VARCHAR(255) NOT NULL,
    descripcion TEXT NOT NULL,
    observaciones VARCHAR(255) DEFAULT NULL,

    -- Optimización compacta y notas clínicas opcionales
    respuestas_binarias BIGINT NOT NULL DEFAULT 0,
    notas_respuestas JSON DEFAULT NULL,

    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_paciente_local_fecha (id_paciente_local, fecha_creacion DESC),
    INDEX idx_uid_paciente_fecha (uid_paciente, fecha_creacion DESC),
    INDEX idx_id_geriatra (id_geriatra),
    CONSTRAINT fk_test_mna_paciente FOREIGN KEY (id_paciente_local) REFERENCES paciente(id_paciente_local) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

