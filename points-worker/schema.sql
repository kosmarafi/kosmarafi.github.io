-- Kosmara · base de datos de puntos (Cloudflare D1). Pégalo en la consola de la base de datos y pulsa Execute.
CREATE TABLE IF NOT EXISTS wallets (
  w TEXT PRIMARY KEY,          -- dirección de Solana o EVM (0x… en minúsculas)
  ref TEXT,                    -- quién le invitó
  created INTEGER,
  last_sig TEXT,               -- última transacción revisada
  scanned INTEGER DEFAULT 0,   -- cuándo se revisó por última vez
  swap REAL DEFAULT 0,         -- puntos por swaps
  lp REAL DEFAULT 0,           -- puntos por posiciones
  refp REAL DEFAULT 0,         -- puntos por referidos
  day TEXT,                    -- día del contador diario de swaps
  day_swap REAL DEFAULT 0,
  flagged INTEGER DEFAULT 0    -- 1 = excluida (abuso)
);
CREATE TABLE IF NOT EXISTS positions (
  pos TEXT PRIMARY KEY,        -- cuenta de la posición en Orca
  w TEXT,
  opened INTEGER,
  last_acc INTEGER,            -- hasta cuándo se han contado los días
  closed INTEGER DEFAULT 0,
  usd REAL DEFAULT 0,
  in_range INTEGER DEFAULT 0,
  pts REAL DEFAULT 0,
  dex TEXT DEFAULT 'orca'       -- orca, ray (Raydium) o met (Meteora)
);
CREATE TABLE IF NOT EXISTS events (
  sig TEXT PRIMARY KEY,        -- firma de la transacción (cada una cuenta una sola vez)
  w TEXT,
  kind TEXT,
  usd REAL,
  pts REAL,
  ts INTEGER
);
CREATE INDEX IF NOT EXISTS wallets_scan ON wallets (flagged, scanned);
CREATE INDEX IF NOT EXISTS wallets_ref ON wallets (ref);
CREATE INDEX IF NOT EXISTS positions_w ON positions (w, closed);

-- Alertas (Telegram / correo)
CREATE TABLE IF NOT EXISTS alerts (
  w TEXT PRIMARY KEY,
  tg_chat TEXT,
  email TEXT,
  prefs TEXT,
  code TEXT,
  created INTEGER,
  last TEXT
);
CREATE INDEX IF NOT EXISTS alerts_code ON alerts(code);

-- Bóveda Kosmara (Base): puntos ×2 por el saldo depositado
CREATE TABLE IF NOT EXISTS vault (
  w TEXT PRIMARY KEY,          -- dirección EVM (0x… en minúsculas)
  last_acc INTEGER,            -- hasta cuándo se han contado los días
  usd REAL DEFAULT 0,          -- saldo en la última lectura
  pts REAL DEFAULT 0
);

-- Puntos v2: bóvedas de otros y préstamos hechos desde Kosmara (se crean solas al usarse)
CREATE TABLE IF NOT EXISTS holds (
  k TEXT PRIMARY KEY,          -- tipo:wallet (je Jupiter Earn, jl Jupiter Lend, evv bóvedas EVM, evb préstamos EVM)
  w TEXT, kind TEXT,
  cap REAL DEFAULT 0,          -- lo que entró desde Kosmara y sigue dentro ($)
  opened INTEGER, last_acc INTEGER, usd REAL DEFAULT 0, pts REAL DEFAULT 0
);
