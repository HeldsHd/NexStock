BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = current_schema()
      AND table_name = 'usuarios'
      AND column_name = 'senha_redefinicao_obrigatoria'
  ) THEN
    ALTER TABLE usuarios
      ADD COLUMN senha_redefinicao_obrigatoria BOOLEAN NOT NULL DEFAULT FALSE;

    UPDATE usuarios
    SET senha_redefinicao_obrigatoria = TRUE;
  END IF;
END $$;

COMMIT;
