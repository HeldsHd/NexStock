BEGIN;

ALTER TABLE produtos
  ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE;

ALTER TABLE categorias
  ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE;

ALTER TABLE movimentacoes
  ADD COLUMN IF NOT EXISTS usuario_id INTEGER REFERENCES usuarios(id) ON DELETE CASCADE;

UPDATE produtos
SET usuario_id = (SELECT MIN(id) FROM usuarios)
WHERE usuario_id IS NULL;

UPDATE categorias
SET usuario_id = (SELECT MIN(id) FROM usuarios)
WHERE usuario_id IS NULL;

UPDATE movimentacoes
SET usuario_id = (SELECT MIN(id) FROM usuarios)
WHERE usuario_id IS NULL;

ALTER TABLE produtos
  ALTER COLUMN usuario_id SET NOT NULL;

ALTER TABLE categorias
  ALTER COLUMN usuario_id SET NOT NULL;

ALTER TABLE movimentacoes
  ALTER COLUMN usuario_id SET NOT NULL;

ALTER TABLE produtos
  DROP CONSTRAINT IF EXISTS produtos_codigo_key;

DROP INDEX IF EXISTS produtos_codigo_lower_unique_idx;
DROP INDEX IF EXISTS categorias_nome_lower_unique_idx;

CREATE UNIQUE INDEX IF NOT EXISTS produtos_usuario_codigo_lower_unique_idx
  ON produtos (usuario_id, LOWER(codigo));

CREATE UNIQUE INDEX IF NOT EXISTS categorias_usuario_nome_lower_unique_idx
  ON categorias (usuario_id, LOWER(nome));

CREATE INDEX IF NOT EXISTS movimentacoes_usuario_created_at_id_idx
  ON movimentacoes (usuario_id, created_at DESC, id DESC);

COMMIT;
