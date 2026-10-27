-- ==============================================================
-- Migración V4: Agregar columna JSON para notas por pregunta
-- Preserva la arquitectura de tabla única manteniendo las notas
-- ==============================================================

ALTER TABLE test_barreras_entorno
    ADD COLUMN notas_respuestas JSON NULL AFTER respuestas_binarias;
