-- Pause classes without deleting (same pattern as products.activo).

ALTER TABLE classes
  ADD COLUMN IF NOT EXISTS activo boolean NOT NULL DEFAULT true;

-- Existing rows must stay on the schedule until someone pauses them.
UPDATE classes SET activo = true WHERE activo IS NOT TRUE;

CREATE INDEX IF NOT EXISTS classes_activo_dia_idx
  ON classes (activo, dia_de_la_semana);