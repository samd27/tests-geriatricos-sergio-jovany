-- ==============================================================
-- Migración V2: Agregar columnas de propietario en inbox_events
-- Mitigación de BOLA / IDOR en /track/{operation_id} (SEC-01)
-- ==============================================================

ALTER TABLE inbox_events
    ADD COLUMN id_usuario VARCHAR(50) NULL AFTER id_operacion,
    ADD COLUMN id_paciente VARCHAR(20) NULL AFTER id_usuario;

CREATE INDEX idx_inbox_usuario ON inbox_events (id_usuario);
CREATE INDEX idx_inbox_paciente ON inbox_events (id_paciente);
