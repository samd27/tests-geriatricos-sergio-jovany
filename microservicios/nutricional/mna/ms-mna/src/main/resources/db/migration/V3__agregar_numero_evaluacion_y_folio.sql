-- ========================================================
-- V3: Agregar número de evaluación por paciente y folio compuesto a MNA
-- ========================================================

ALTER TABLE test_mna
    ADD COLUMN numero_evaluacion INT NOT NULL DEFAULT 1 COMMENT 'Número correlativo de evaluación del paciente (1, 2, 3...)',
    ADD COLUMN folio VARCHAR(32) DEFAULT NULL COMMENT 'Folio clínico compuesto (ej. MNA-0001)';

ALTER TABLE test_mna
    ADD UNIQUE INDEX uq_test_mna_folio (folio),
    ADD INDEX idx_mna_paciente_eval (uid_paciente, numero_evaluacion);

ALTER TABLE inbox_events
    ADD COLUMN folio VARCHAR(32) DEFAULT NULL,
    ADD COLUMN numero_evaluacion INT DEFAULT NULL;

-- Asignar folio a registros existentes si hubiese datos de prueba
UPDATE test_mna
SET folio = CONCAT('MNA-', LPAD(id_test, 4, '0'))
WHERE folio IS NULL;

