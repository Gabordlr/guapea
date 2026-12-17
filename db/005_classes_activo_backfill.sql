-- If 004 ran before backfill was added, run this once on Neon.
UPDATE classes SET activo = true WHERE activo IS NOT TRUE;