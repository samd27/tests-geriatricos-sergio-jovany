-- ========================================================
-- V2: Agregar número de evaluación por paciente y folio compuesto a CESD-7
-- ========================================================

ALTER TABLE test_cesd7
    ADD COLUMN numero_evaluacion INT NOT NULL DEFAULT 1 COMMENT 'Número correlativo de evaluación del paciente (1, 2, 3...)',
    ADD COLUMN folio VARCHAR(32) DEFAULT NULL COMMENT 'Folio clínico compuesto (ej. CESD7-0001)';

ALTER TABLE test_cesd7
    ADD UNIQUE INDEX uq_test_cesd7_folio (folio),
    ADD INDEX idx_cesd7_paciente_eval (uid_paciente, numero_evaluacion);

ALTER TABLE inbox_events
    ADD COLUMN folio VARCHAR(32) DEFAULT NULL,
    ADD COLUMN numero_evaluacion INT DEFAULT NULL;

-- Asignar folio a registros existentes si hubiese datos de prueba
UPDATE test_cesd7
SET folio = CONCAT('CESD7-', LPAD(id_test, 4, '0'))
WHERE folio IS NULL;

