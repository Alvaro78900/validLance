-- Fase 1 · Cuentas y perfil
-- La contraseña nunca llega al servidor: llega una clave derivada en el
-- navegador (PBKDF2) y aquí se guarda solo su huella con sal propia.

CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  email       TEXT NOT NULL UNIQUE,
  pw_salt     TEXT NOT NULL,
  pw_hash     TEXT NOT NULL,
  rc_salt     TEXT NOT NULL,
  rc_hash     TEXT NOT NULL,
  consent_v   TEXT NOT NULL,
  consent_at  INTEGER NOT NULL,
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL
);

CREATE TABLE sessions (
  token_hash  TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  last_seen   INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

CREATE TABLE profiles (
  user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  alias       TEXT NOT NULL DEFAULT '',
  bio         TEXT NOT NULL DEFAULT '',
  project     TEXT NOT NULL DEFAULT '',
  pitch       TEXT NOT NULL DEFAULT '',
  sector      TEXT NOT NULL DEFAULT '',
  stage       TEXT NOT NULL DEFAULT '',
  model       TEXT NOT NULL DEFAULT '',
  skills      TEXT NOT NULL DEFAULT '[]',
  needs       TEXT NOT NULL DEFAULT '[]',
  looking     TEXT NOT NULL DEFAULT '[]',
  updated_at  INTEGER NOT NULL
);

-- Intentos (para frenar robots). Claves cifradas, se borran a las 24 h.
CREATE TABLE attempts (
  k   TEXT NOT NULL,
  at  INTEGER NOT NULL
);
CREATE INDEX attempts_k ON attempts(k, at);
