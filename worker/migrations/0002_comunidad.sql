-- Fase 2 · Comunidad: publicaciones, encuesta, opiniones, créditos y denuncias.
-- Planes preparados (sin pagos todavía): todos empiezan en «free».

ALTER TABLE users ADD COLUMN plan TEXT NOT NULL DEFAULT 'free';
ALTER TABLE users ADD COLUMN plan_until INTEGER;

-- Proyecto publicado en el muro (con su encuesta).
CREATE TABLE posts (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  pitch        TEXT NOT NULL DEFAULT '',
  sector       TEXT NOT NULL DEFAULT '',
  stage        TEXT NOT NULL DEFAULT '',
  model        TEXT NOT NULL DEFAULT '',
  ask          TEXT NOT NULL DEFAULT '[]',    -- sobre qué pide opinión
  metrics      TEXT NOT NULL DEFAULT 'null',  -- cifras declaradas por el autor
  landing_url  TEXT NOT NULL DEFAULT '',
  questions    TEXT NOT NULL DEFAULT '[]',    -- encuesta (sin preguntas de email)
  has_landing  INTEGER NOT NULL DEFAULT 0,
  hidden       INTEGER NOT NULL DEFAULT 0,    -- 1 = oculto por denuncias
  seen_at      INTEGER NOT NULL DEFAULT 0,    -- última vez que el autor vio sus opiniones
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX posts_user ON posts(user_id);
CREATE INDEX posts_list ON posts(hidden, updated_at);

-- La landing va aparte para no leerla al listar el muro.
CREATE TABLE post_landing (
  post_id  TEXT PRIMARY KEY REFERENCES posts(id) ON DELETE CASCADE,
  html     TEXT NOT NULL
);

-- Opiniones: una por persona y proyecto.
CREATE TABLE feedback (
  id          TEXT PRIMARY KEY,
  post_id     TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  author_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  verdict     TEXT NOT NULL,                 -- yes | maybe | no
  ratings     TEXT NOT NULL DEFAULT '{}',    -- clarity, interest, price (1 a 5)
  text        TEXT NOT NULL,
  answers     TEXT NOT NULL DEFAULT '{}',    -- respuestas a la encuesta
  helpful     INTEGER NOT NULL DEFAULT 0,
  hidden      INTEGER NOT NULL DEFAULT 0,    -- 1 = el autor del proyecto la denunció
  created_at  INTEGER NOT NULL,
  UNIQUE (post_id, author_id)
);
CREATE INDEX feedback_post ON feedback(post_id, created_at);
CREATE INDEX feedback_author ON feedback(author_id, created_at);

-- Libro de créditos: el saldo es la suma de los movimientos.
CREATE TABLE credits (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  delta    INTEGER NOT NULL,
  reason   TEXT NOT NULL,                    -- welcome | give | helpful | receive | refund
  ref      TEXT NOT NULL DEFAULT '',
  at       INTEGER NOT NULL
);
CREATE INDEX credits_user ON credits(user_id, reason, at);

-- Denuncias: una por persona y contenido.
CREATE TABLE reports (
  reporter_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL,                -- post | feedback
  target_id    TEXT NOT NULL,
  reason       TEXT NOT NULL,
  at           INTEGER NOT NULL,
  PRIMARY KEY (reporter_id, kind, target_id)
);
CREATE INDEX reports_target ON reports(kind, target_id);
