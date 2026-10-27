-- ==============================================================
-- Migración V3: Fusión de tablas a máscara de bits de 64 bits
-- y gestión de Pacientes con ID local secuencial (INGER)
-- ==============================================================

-- 1. Tabla de Pacientes locales del microservicio
CREATE TABLE IF NOT EXISTS paciente (
    id_paciente_local BIGINT AUTO_INCREMENT PRIMARY KEY,
    uid_paciente VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_uid_paciente (uid_paciente)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Eliminar tabla secundaria de respuestas
DROP TABLE IF EXISTS respuesta_barreras_entorno;

-- 3. Limpiar tabla previa de tests para ajuste de esquema
TRUNCATE TABLE test_barreras_entorno;

-- 4. Modificar estructura de test_barreras_entorno
ALTER TABLE test_barreras_entorno
    DROP INDEX idx_paciente_fecha,
    DROP COLUMN id_paciente,
    ADD COLUMN id_paciente_local BIGINT NOT NULL AFTER tipo_test,
    ADD COLUMN uid_paciente VARCHAR(64) NOT NULL AFTER id_paciente_local,
    ADD COLUMN respuestas_binarias BIGINT NOT NULL DEFAULT 0 AFTER fecha_creacion,
    MODIFY COLUMN barreras_actividad_fisica BOOLEAN NOT NULL DEFAULT FALSE,
    MODIFY COLUMN barreras_dispositivos_auxiliares BOOLEAN NOT NULL DEFAULT FALSE,
    MODIFY COLUMN barreras_participacion_social BOOLEAN NOT NULL DEFAULT FALSE;

-- 5. Clave foránea e índices de búsqueda y seguridad BOLA/IDOR
ALTER TABLE test_barreras_entorno
    ADD CONSTRAINT fk_test_paciente_local
        FOREIGN KEY (id_paciente_local) REFERENCES paciente (id_paciente_local)
        ON DELETE CASCADE,
    ADD INDEX idx_paciente_local_fecha (id_paciente_local, fecha_creacion DESC),
    ADD INDEX idx_uid_paciente_fecha (uid_paciente, fecha_creacion DESC);
