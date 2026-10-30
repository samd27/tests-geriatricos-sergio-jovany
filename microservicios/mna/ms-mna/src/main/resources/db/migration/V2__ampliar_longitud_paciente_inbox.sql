-- ========================================================
-- V2: Ampliar longitud de id_paciente en inbox_events
-- Para compatibilidad total con identificadores UUID (RFC 4122) y alineacion con tabla paciente
-- ========================================================

ALTER TABLE inbox_events MODIFY COLUMN id_paciente VARCHAR(64);

