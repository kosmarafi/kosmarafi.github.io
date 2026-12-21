/* Kosmara · contador de puntos (Cloudflare Worker + base de datos D1).
 *
 * Qué hace:
 *  - La web registra la wallet conectada (POST /register) y muestra sus puntos (GET /me) y la clasificación (GET /top).
 *  - Cada hora (Cron Trigger) revisa en la cadena las transacciones de esas wallets que llevan la marca
 *    «kosmara» (programa Memo) y suma puntos:
 *      · Swap: 1 punto por cada dólar movido. El volumen se calcula a partir de la comisión de Kosmara
 *        (0,2 %) que llega a la cuenta de cobro, así que no se puede inflar desde fuera.
 *      · Posición de liquidez en Orca abierta desde Kosmara: 1 punto por cada 10 $ y día;
 *        x2 si está en rango y x1,5 a partir de 30 días abierta. El valor se lee de la cadena cada día.
 *      · Referidos: quien invita recibe el 10 % de los puntos de sus invitados (sin quitárselos a ellos).
 *  - Límites contra abusos: volumen mínimo por swap, tope diario de puntos por swaps, valor mínimo
 *    por posición y wallets marcadas a mano (GET /admin/flag).
 *
 * Variables (Settings → Variables and Secrets):
 *  HELIUS_RPC      (secreto) URL completa del RPC de Helius con su clave, SIN restricción de dominio.
 *  ALLOWED_ORIGIN  https://kosmarafi.github.io
 *  ADMIN_KEY       (secreto) clave larga para /admin/flag
 *  SEASON_START    fecha de inicio de la temporada, p. ej. 2026-12-09
 *  RELAY_API_KEY   (secreto) clave de Relay para POST /relay/quote (depósitos desde Solana en una firma)
 * Enlace a la base de datos D1 con el nombre DB (ver schema.sql y LEEME.md).
 */

const FEE_TO = "7ZeR8DKhdDDXsYHk5oBWPvf9edAzF6cvaJBmuJsry9Uw"; // cuenta KOSMARA SOL (comisiones de swap)
const FEE_RATE = 0.002; // 0,2 %
const WHIRLPOOL = "whirLbMiicVdio4qvUfM5KAg6Ct8VwpYzGff3uctyCc";
const SOL_MINT = "So11111111111111111111111111111111111111112";
const STABLE = { EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: 1, Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: 1 };

const RULES = {
  swapPerUsd: 1, // puntos por dólar de swap
  swapMinUsd: 10, // swaps más pequeños no puntúan
  swapDailyCap: 5000, // máximo de puntos por swaps al día y wallet
  lpUsdPerPoint: 10, // 1 punto por cada 10 $ y día
  lpInRange: 2,
  lpLongDays: 30,
  lpLongMult: 1.5,
  lpMinUsd: 20, // posiciones más pequeñas no puntúan
  refShare: 0.1, // 10 % para quien invita
  vaultUsdPerPoint: 10, // Bóveda Kosmara: 1 punto por cada 10 $ y día…
  vaultMult: 2, // …con ×2
  vaultMinUsd: 20,
};
/* Bóveda Kosmara (Base): ERC-4626 sobre Morpho, activo USDC (6 decimales) */
const KZ_VAULT = "0x6C10bf4e658C1e247f84d2190Ee59f26e9723919";
const VAULTS_PER_RUN = 100;
const WALLETS_PER_RUN = 12; // límite de peticiones del plan gratuito (50 por ejecución)
const POSITIONS_PER_RUN = 100;
const DAY = 86400;

/* ---------- utilidades ---------- */
const now = () => Math.floor(Date.now() / 1000);
const today = () => new Date().toISOString().slice(0, 10);
const isSol = (a) => typeof a === "string" && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);
const isEvm = (a) => typeof a === "string" && /^0x[0-9a-fA-F]{40}$/.test(a);
const isAddr = (a) => isSol(a) || isEvm(a);
const normW = (a) => (isEvm(a) ? a.toLowerCase() : a);

/* Comisión de Kosmara en Relay: 20 bps (0,2 %) del importe de entrada; se acumula en USDC de Base y se reclama desde esta wallet. */
const RELAY_FEE_TO = "0xFB6db00f8Dc3909C11aE836e7D8d249869d4a154", RELAY_FEE_BPS = 20;
function cors(env, res) {
  const h = new Headers(res.headers);
  h.set("Access-Control-Allow-Origin", env.ALLOWED_ORIGIN || "*");
  h.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  h.set("Access-Control-Allow-Headers", "content-type");
  h.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, headers: h });
}
const json = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json" } });

async function rpc(env, method, params) {
  const r = await fetch(env.HELIUS_RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw new Error(method + ": " + (j.error.message || "error"));
  return j.result;
}
// Varias llamadas en una sola petición HTTP (cuenta como una sola para el límite del plan gratuito).
async function rpcBatch(env, calls) {
  if (!calls.length) return [];
  const body = calls.map((c, i) => ({ jsonrpc: "2.0", id: i, method: c[0], params: c[1] }));
  const r = await fetch(env.HELIUS_RPC, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!Array.isArray(j)) throw new Error("El RPC no admite lotes");
  const out = [];
  for (const x of j) out[x.id] = x.error ? null : x.result;
  return out;
}

async function prices(mints) {
  const ids = [...new Set(mints)].filter(Boolean);
  const P = {};
  for (const m of ids) if (STABLE[m]) P[m] = 1;
  const ask = ids.filter((m) => !P[m]);
  if (ask.length) {
    try {
      const r = await fetch("https://lite-api.jup.ag/price/v3?ids=" + ask.slice(0, 50).join(","));
      const j = await r.json();
      for (const m of ask) if (j[m] && j[m].usdPrice) P[m] = +j[m].usdPrice;
    } catch (e) {}
  }
  return P;
}

const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function b58(bytes) {
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let s = "";
  while (n > 0n) {
    s = B58[Number(n % 58n)] + s;
    n /= 58n;
  }
  for (const b of bytes) {
    if (b !== 0) break;
    s = "1" + s;
  }
  return s;
}
const u128 = (d, o) => {
  let v = 0n;
  for (let i = 15; i >= 0; i--) v = (v << 8n) + BigInt(d[o + i]);
  return v;
};
const i32 = (d, o) => new DataView(d.buffer, d.byteOffset).getInt32(o, true);

/* ---------- puntos ---------- */
async function addPoints(env, w, kind, pts) {
  if (!(pts > 0)) return;
  const col = kind === "swap" ? "swap" : "lp";
  await env.DB.prepare(`UPDATE wallets SET ${col}=${col}+?1 WHERE w=?2`).bind(pts, w).run();
  const row = await env.DB.prepare("SELECT ref FROM wallets WHERE w=?1").bind(w).first();
  if (row && row.ref) await env.DB.prepare("UPDATE wallets SET refp=refp+?1 WHERE w=?2 AND flagged=0").bind(pts * RULES.refShare, row.ref).run();
}

/* Lee las transacciones nuevas de una wallet y apunta swaps y posiciones abiertas desde Kosmara */
async function scanWallet(env, wr, solUsd) {
  const opt = { limit: 100 };
  if (wr.last_sig) opt.until = wr.last_sig;
  const sigs = (await rpc(env, "getSignaturesForAddress", [wr.w, opt])) || [];
  const mine = sigs.filter((s) => !s.err && s.memo && /kosmara:v1/.test(s.memo) && (s.blockTime || 0) >= (wr.since || 0));
  if (sigs.length) await env.DB.prepare("UPDATE wallets SET last_sig=?1 WHERE w=?2").bind(sigs[0].signature, wr.w).run();
  if (!mine.length) return;
  const txs = await rpcBatch(env, mine.map((s) => ["getTransaction", [s.signature, { encoding: "jsonParsed", maxSupportedTransactionVersion: 1, commitment: "confirmed" }]]));
  for (let i = 0; i < mine.length; i++) {
    const tx = txs[i];
    if (!tx || (tx.meta && tx.meta.err)) continue;
    const sig = mine[i].signature;
    const seen = await env.DB.prepare("SELECT 1 FROM events WHERE sig=?1").bind(sig).first();
    if (seen) continue;
    const all = [].concat(tx.transaction.message.instructions || [], ...((tx.meta && tx.meta.innerInstructions) || []).map((x) => x.instructions || []));
    // 1) comisión de Kosmara → volumen del swap
    let lam = 0;
    for (const ix of all) {
      const p = ix.parsed;
      if (ix.program === "system" && p && p.type === "transfer" && p.info && p.info.destination === FEE_TO && p.info.source === wr.w) lam += +p.info.lamports || 0;
    }
    let pts = 0, usd = 0, kind = "tx";
    if (lam > 0 && solUsd > 0) {
      kind = "swap";
      usd = ((lam / 1e9) * solUsd) / FEE_RATE;
      if (usd >= RULES.swapMinUsd) {
        const d = today();
        const cur = await env.DB.prepare("SELECT day, day_swap FROM wallets WHERE w=?1").bind(wr.w).first();
        const used = cur && cur.day === d ? cur.day_swap : 0;
        pts = Math.max(0, Math.min(usd * RULES.swapPerUsd, RULES.swapDailyCap - used));
        await env.DB.prepare("UPDATE wallets SET day=?1, day_swap=?2 WHERE w=?3").bind(d, used + pts, wr.w).run();
      }
    }
    // 2) posición de Orca creada en esta transacción (cuenta nueva del programa Whirlpool de 216 bytes)
    for (const ix of all) {
      const p = ix.parsed;
      if (ix.program === "system" && p && p.type === "createAccount" && p.info && p.info.owner === WHIRLPOOL && +p.info.space === 216) {
        kind = kind === "swap" ? "swap+lp" : "lp";
        const t = mine[i].blockTime || now();
        await env.DB.prepare("INSERT OR IGNORE INTO positions (pos, w, opened, last_acc) VALUES (?1, ?2, ?3, ?3)").bind(p.info.newAccount, wr.w, t).run();
      }
    }
    await env.DB.prepare("INSERT OR IGNORE INTO events (sig, w, kind, usd, pts, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(sig, wr.w, kind, usd, pts, mine[i].blockTime || now()).run();
    if (pts > 0) await addPoints(env, wr.w, "swap", pts);
  }
}

/* Una vez al día por posición: lee su valor y si está en rango, y suma los puntos de los días completos */
async function accruePositions(env) {
  const t = now();
  const { results } = await env.DB.prepare("SELECT p.pos, p.w, p.opened, p.last_acc FROM positions p JOIN wallets w ON w.w=p.w WHERE p.closed=0 AND w.flagged=0 AND p.last_acc<=?1 LIMIT ?2").bind(t - DAY, POSITIONS_PER_RUN).all();
  if (!results.length) return;
  const pa = (await rpc(env, "getMultipleAccounts", [results.map((r) => r.pos), { encoding: "base64" }])).value;
  const P = [];
  results.forEach((r, i) => {
    const a = pa[i];
    if (!a || a.owner !== WHIRLPOOL) return P.push({ r, closed: true });
    const d = b64(a.data[0]);
    P.push({ r, pool: b58(d.slice(8, 40)), liq: u128(d, 72), lo: i32(d, 88), hi: i32(d, 92) });
  });
  const pools = [...new Set(P.filter((x) => x.pool).map((x) => x.pool))];
  const W = {};
  if (pools.length) {
    const wa = (await rpc(env, "getMultipleAccounts", [pools, { encoding: "base64" }])).value;
    pools.forEach((k, i) => {
      if (!wa[i]) return;
      const d = b64(wa[i].data[0]);
      W[k] = { sp: Number(u128(d, 65)) / 2 ** 64, tick: i32(d, 81), mA: b58(d.slice(101, 133)), mB: b58(d.slice(181, 213)) };
    });
  }
  const mints = [...new Set(Object.values(W).flatMap((w) => [w.mA, w.mB]))];
  const DEC = {};
  if (mints.length) {
    const ma = (await rpc(env, "getMultipleAccounts", [mints, { encoding: "base64" }])).value;
    mints.forEach((m, i) => {
      if (ma[i]) DEC[m] = b64(ma[i].data[0])[44];
    });
  }
  const PX = await prices(mints);
  for (const x of P) {
    const r = x.r;
    if (x.closed) {
      await env.DB.prepare("UPDATE positions SET closed=1 WHERE pos=?1").bind(r.pos).run();
      continue;
    }
    const w = W[x.pool];
    const days = Math.floor((t - r.last_acc) / DAY);
    if (!w || days < 1) continue;
    const L = Number(x.liq);
    const sa = Math.pow(1.0001, x.lo / 2), sb = Math.pow(1.0001, x.hi / 2), sp = w.sp;
    let a = 0, b = 0;
    if (sp <= sa) a = (L * (sb - sa)) / (sa * sb);
    else if (sp >= sb) b = L * (sb - sa);
    else {
      a = (L * (sb - sp)) / (sp * sb);
      b = L * (sp - sa);
    }
    const usd = (a / 10 ** (DEC[w.mA] ?? 9)) * (PX[w.mA] || 0) + (b / 10 ** (DEC[w.mB] ?? 6)) * (PX[w.mB] || 0);
    const inRange = w.tick >= x.lo && w.tick < x.hi;
    const long = t - r.opened >= RULES.lpLongDays * DAY;
    const pts = usd >= RULES.lpMinUsd ? (usd / RULES.lpUsdPerPoint) * days * (inRange ? RULES.lpInRange : 1) * (long ? RULES.lpLongMult : 1) : 0;
    await env.DB.prepare("UPDATE positions SET last_acc=last_acc+?1, usd=?2, in_range=?3, pts=pts+?4 WHERE pos=?5").bind(days * DAY, usd, inRange ? 1 : 0, pts, r.pos).run();
    if (pts > 0) await addPoints(env, r.w, "lp", pts);
  }
}

/* Bóvedas Kosmara: una vez al día lee el saldo de cada wallet EVM inscrita en todas las bóvedas y suma 1 punto por cada 10 $ y día, ×2 */
async function evmBatch(rpcUrl, calls) {
  const r = await fetch(rpcUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(calls.map((c, i) => ({ jsonrpc: "2.0", id: i, method: "eth_call", params: [c, "latest"] }))) });
  const j = await r.json();
  const out = [];
  (Array.isArray(j) ? j : []).forEach((x) => (out[x.id] = x.result && x.result !== "0x" ? BigInt(x.result) : 0n));
  return out;
}
/* Lista de Bóvedas Kosmara (una por red). Se lee de la web, así que para añadir una bóveda nueva
 * basta con añadirla a kz-vaults.json en GitHub: no hace falta tocar este Worker. */
const KZ_LIST = "https://kosmarafi.github.io/kz-vaults.json";
const KZ_DEFAULT = [{ chain: 8453, rpc: "https://mainnet.base.org", vault: KZ_VAULT, asset: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", dec: 6, llama: "base", stable: true }];
async function kzVaults(env) {
  try {
    const r = await fetch(KZ_LIST + "?t=" + Math.floor(Date.now() / 3600000), { cf: { cacheTtl: 600 } });
    const j = await r.json();
    if (Array.isArray(j) && j.length) return j.filter((v) => v && isEvm(v.vault) && v.rpc);
  } catch (e) {}
  return KZ_DEFAULT;
}
async function accrueVault(env) {
  const t = now();
  const { results } = await env.DB.prepare("SELECT v.w, v.last_acc FROM vault v JOIN wallets w ON w.w=v.w WHERE w.flagged=0 AND v.last_acc<=?1 LIMIT ?2").bind(t - DAY, VAULTS_PER_RUN).all();
  if (!results.length) return;
  const V = await kzVaults(env);
  const pad = (a) => a.slice(2).toLowerCase().padStart(64, "0");
  const ids = V.filter((v) => !v.stable && v.llama && isEvm(v.asset)).map((v) => v.llama + ":" + v.asset);
  let PX = {};
  if (ids.length) {
    try {
      PX = (await (await fetch("https://coins.llama.fi/prices/current/" + ids.join(","))).json()).coins || {};
    } catch (e) {}
  }
  const usd = results.map(() => 0), ok = results.map(() => true);
  for (const v of V) {
    try {
      const sh = await evmBatch(v.rpc, results.map((r) => ({ to: v.vault, data: "0x70a08231" + pad(r.w) })));
      const has = results.map((r, i) => (sh[i] || 0n) > 0n);
      if (!has.some(Boolean)) {
        results.forEach((r, i) => { if (sh[i] === undefined) ok[i] = false; });
        continue;
      }
      const as = await evmBatch(v.rpc, results.map((r, i) => ({ to: v.vault, data: "0x07a2d13a" + (sh[i] || 0n).toString(16).padStart(64, "0") })));
      const px = v.stable ? 1 : (PX[v.llama + ":" + v.asset] || {}).price || 0;
      results.forEach((r, i) => {
        if (sh[i] === undefined || as[i] === undefined) ok[i] = false;
        else if (has[i]) usd[i] += (Number(as[i]) / 10 ** (v.dec || 18)) * px;
      });
    } catch (e) {
      results.forEach((r, i) => (ok[i] = false));
    }
  }
  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const days = Math.floor((t - r.last_acc) / DAY);
    if (days < 1 || !ok[i]) continue;
    const pts = usd[i] >= RULES.vaultMinUsd ? (usd[i] / RULES.vaultUsdPerPoint) * days * RULES.vaultMult : 0;
    await env.DB.prepare("UPDATE vault SET last_acc=last_acc+?1, usd=?2, pts=pts+?3 WHERE w=?4").bind(days * DAY, usd[i], pts, r.w).run();
    if (pts > 0) await addPoints(env, r.w, "lp", pts);
  }
}

async function cron(env) {
  const P = await prices([SOL_MINT]);
  const solUsd = P[SOL_MINT] || 0;
  const since = Math.floor(Date.parse(env.SEASON_START || "2026-12-09") / 1000);
  const { results } = await env.DB.prepare("SELECT w, last_sig FROM wallets WHERE flagged=0 AND w NOT LIKE '0x%' ORDER BY scanned ASC LIMIT ?1").bind(WALLETS_PER_RUN).all();
  for (const wr of results) {
    try {
      await scanWallet(env, Object.assign({ since }, wr), solUsd);
    } catch (e) {}
    await env.DB.prepare("UPDATE wallets SET scanned=?1 WHERE w=?2").bind(now(), wr.w).run();
  }
  try {
    await accruePositions(env);
  } catch (e) {}
  try {
    await accrueVault(env);
  } catch (e) {}
  try {
    await alertsCron(env);
  } catch (e) {}
}


/* ---------- Alertas por Telegram (y correo más adelante) ----------
 * Variables nuevas: TG_BOT_TOKEN (secreto, de @BotFather), TG_BOT_NAME (nombre del bot sin @), TG_SECRET (texto largo inventado).
 * Activar el webhook una vez: abre https://TU-WORKER/admin/tgsetup?key=TU_ADMIN_KEY
 * Flujo: la web pide un código (POST /alerts/start), abre t.me/<bot>?start=<código>, el usuario pulsa Iniciar
 * y el bot guarda su chat. Las preferencias (qué avisos quiere) llegan con POST /alerts/prefs. */
const AL_KEYS = ["apy", "better", "liq", "depeg", "hf", "range"];
function code6() { const a = new Uint8Array(9); crypto.getRandomValues(a); return Array.from(a, (x) => "abcdefghjkmnpqrstuvwxyz23456789"[x % 31]).join(""); }
async function tg(env, method, body) {
  if (!env.TG_BOT_TOKEN) throw new Error("Falta TG_BOT_TOKEN");
  const r = await fetch("https://api.telegram.org/bot" + env.TG_BOT_TOKEN + "/" + method, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}
/* ---------- Firma de la wallet: demuestra que quien pide el cambio es el dueño de la dirección ---------- */
function b58dec(s) { let n = 0n; for (const c of s) { const i = B58.indexOf(c); if (i < 0) throw new Error("b58"); n = n * 58n + BigInt(i); } const out = []; while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; } for (const c of s) { if (c === "1") out.unshift(0); else break; } return new Uint8Array(out); }
const KM = (1n << 64n) - 1n, KRC = [0x1n, 0x8082n, 0x800000000000808an, 0x8000000080008000n, 0x808bn, 0x80000001n, 0x8000000080008081n, 0x8000000000008009n, 0x8an, 0x88n, 0x80008009n, 0x8000000an, 0x8000808bn, 0x800000000000008bn, 0x8000000000008089n, 0x8000000000008003n, 0x8000000000008002n, 0x8000000000000080n, 0x800an, 0x800000008000000an, 0x8000000080008081n, 0x8000000000008080n, 0x80000001n, 0x8000000080008008n];
const KROT = [[0, 36, 3, 41, 18], [1, 44, 10, 45, 2], [62, 6, 43, 15, 61], [28, 55, 25, 21, 56], [27, 20, 39, 8, 14]];
const krol = (v, n) => (n ? ((v << BigInt(n)) | (v >> BigInt(64 - n))) & KM : v);
function keccak(bytes) {
  const b = Array.from(bytes); b.push(1); while (b.length % 136) b.push(0); b[b.length - 1] |= 0x80;
  const s = new Array(25).fill(0n), C = [], D = [], B = new Array(25);
  for (let o = 0; o < b.length; o += 136) {
    for (let i = 0; i < 17; i++) { let v = 0n; for (let k = 7; k >= 0; k--) v = (v << 8n) | BigInt(b[o + i * 8 + k]); s[i] ^= v; }
    for (let r = 0; r < 24; r++) {
      for (let x = 0; x < 5; x++) C[x] = s[x] ^ s[x + 5] ^ s[x + 10] ^ s[x + 15] ^ s[x + 20];
      for (let x = 0; x < 5; x++) D[x] = C[(x + 4) % 5] ^ krol(C[(x + 1) % 5], 1);
      for (let x = 0; x < 25; x++) s[x] ^= D[x % 5];
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) B[y + 5 * ((2 * x + 3 * y) % 5)] = krol(s[x + 5 * y], KROT[x][y]);
      for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) s[x + 5 * y] = B[x + 5 * y] ^ ((~B[(x + 1) % 5 + 5 * y] & KM) & B[(x + 2) % 5 + 5 * y]);
      s[0] ^= KRC[r];
    }
  }
  const out = new Uint8Array(32); for (let i = 0; i < 4; i++) { let l = s[i]; for (let k = 0; k < 8; k++) { out[i * 8 + k] = Number(l & 255n); l >>= 8n; } } return out;
}
/* secp256k1 (coordenadas jacobianas) para recuperar la dirección de una firma personal_sign */
const P = 2n ** 256n - 2n ** 32n - 977n, N = 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n;
const GX = 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n, GY = 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n;
const md = (a, m = P) => ((a % m) + m) % m;
function mpow(b, e, m) { let r = 1n; b = md(b, m); while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
const inv = (a, m = P) => mpow(a, m - 2n, m);
function jdbl([X, Y, Z]) { if (Y === 0n) return [0n, 1n, 0n]; const S = md(4n * X * Y * Y), M = md(3n * X * X), X3 = md(M * M - 2n * S), Y3 = md(M * (S - X3) - 8n * Y ** 4n), Z3 = md(2n * Y * Z); return [X3, Y3, Z3]; }
function jadd(A, B) {
  if (A[2] === 0n) return B; if (B[2] === 0n) return A;
  const [X1, Y1, Z1] = A, [X2, Y2, Z2] = B, Z1s = md(Z1 * Z1), Z2s = md(Z2 * Z2), U1 = md(X1 * Z2s), U2 = md(X2 * Z1s), S1 = md(Y1 * Z2s * Z2), S2 = md(Y2 * Z1s * Z1);
  if (U1 === U2) return S1 === S2 ? jdbl(A) : [0n, 1n, 0n];
  const H = md(U2 - U1), R = md(S2 - S1), H2 = md(H * H), H3 = md(H * H2), X3 = md(R * R - H3 - 2n * U1 * H2), Y3 = md(R * (U1 * H2 - X3) - S1 * H3), Z3 = md(H * Z1 * Z2);
  return [X3, Y3, Z3];
}
function jmul(Pt, k) { let R = [0n, 1n, 0n], Q = Pt; while (k > 0n) { if (k & 1n) R = jadd(R, Q); Q = jdbl(Q); k >>= 1n; } return R; }
function aff([X, Y, Z]) { const zi = inv(Z), z2 = md(zi * zi); return [md(X * z2), md(Y * z2 * zi)]; }
const hex = (u8) => Array.from(u8, (x) => x.toString(16).padStart(2, "0")).join("");
function ecrecover(hash, sigHex) {
  const s = sigHex.replace(/^0x/, ""); if (s.length !== 130) return null;
  const r = BigInt("0x" + s.slice(0, 64)), sv = BigInt("0x" + s.slice(64, 128)); let v = parseInt(s.slice(128, 130), 16); if (v >= 27) v -= 27; if (v > 1 || r <= 0n || r >= N || sv <= 0n || sv >= N) return null;
  const x = r, ysq = md(x ** 3n + 7n); let y = mpow(ysq, (P + 1n) / 4n, P); if (md(y * y) !== ysq) return null; if ((y & 1n) !== BigInt(v)) y = P - y;
  const e = BigInt("0x" + hex(hash)) % N, ri = inv(r, N), u1 = md(-e * ri, N), u2 = md(sv * ri, N);
  const Q = aff(jadd(jmul([GX, GY, 1n], u1), jmul([x, y, 1n], u2)));
  const pub = new Uint8Array(64); const qx = Q[0].toString(16).padStart(64, "0"), qy = Q[1].toString(16).padStart(64, "0");
  for (let i = 0; i < 32; i++) { pub[i] = parseInt(qx.substr(i * 2, 2), 16); pub[32 + i] = parseInt(qy.substr(i * 2, 2), 16); }
  return "0x" + hex(keccak(pub)).slice(24);
}
/* Mensaje firmado: "Kosmara · avisos\nWallet: <w>\nAcción: alertas\nFecha: <ms>" con menos de 10 min de antigüedad (la web lo reutiliza esos minutos para no pedir otra firma) */
async function walletSigned(b, path) {
  const w = String(b.w || ""), msg = String(b.msg || ""), sig = String(b.sig || "");
  const m = /^Kosmara · avisos\nWallet: (\S+)\nAcción: (\S+)\nFecha: (\d+)$/.exec(msg);
  if (!m || m[1] !== w || m[2] !== "alertas" || Math.abs(Date.now() - Number(m[3])) > 600000) return false;
  const bytes = new TextEncoder().encode(msg);
  if (/^0x[0-9a-fA-F]{40}$/.test(w)) {
    const pre = new TextEncoder().encode("\x19Ethereum Signed Message:\n" + bytes.length), all = new Uint8Array(pre.length + bytes.length); all.set(pre); all.set(bytes, pre.length);
    return ecrecover(keccak(all), sig) === w.toLowerCase();
  }
  try {
    const key = await crypto.subtle.importKey("raw", b58dec(w), { name: "Ed25519" }, false, ["verify"]);
    const sb = Uint8Array.from(atob(sig), (c) => c.charCodeAt(0));
    return await crypto.subtle.verify({ name: "Ed25519" }, key, sb, bytes);
  } catch (e) { return false; }
}

function shortW(w) { return w.slice(0, 4) + "…" + w.slice(-4); }
function maskMail(e) { if (!e) return null; const [a, d] = String(e).split("@"); return (a || "").slice(0, 2) + "***@" + (d || ""); }
async function alertsApi(req, env, u) {
  const isW = (w) => isAddr(w) || /^0x[0-9a-fA-F]{40}$/.test(w || "");
  if (u.pathname === "/alerts/me") {
    const w = u.searchParams.get("w");
    if (!isW(w)) return json({ error: "Dirección no válida" }, 400);
    const r = await env.DB.prepare("SELECT tg_chat, email, prefs FROM alerts WHERE w=?1").bind(w).first();
    return json({ ready: !!(env.TG_BOT_TOKEN && env.TG_BOT_NAME), bot: env.TG_BOT_NAME || null, tg: !!(r && r.tg_chat), email: maskMail(r && r.email), prefs: r && r.prefs ? JSON.parse(r.prefs) : null });
  }
  if (req.method !== "POST") return null;
  let b = {};
  try { b = await req.json(); } catch (e) {}
  if (u.pathname.startsWith("/alerts/") && !isW(b.w)) return json({ error: "Dirección no válida" }, 400);
  /* Solo el dueño de la wallet puede cambiar sus avisos: la petición lleva un mensaje firmado por esa wallet */
  if (u.pathname.startsWith("/alerts/") && !(await walletSigned(b, u.pathname))) return json({ error: "Firma de la wallet no válida o caducada. Vuelve a intentarlo." }, 401);
  if (u.pathname === "/alerts/start") {
    if (!env.TG_BOT_TOKEN || !env.TG_BOT_NAME) return json({ error: "Las alertas por Telegram aún no están activas." }, 503);
    const c = code6();
    await env.DB.prepare("INSERT INTO alerts (w, code, created) VALUES (?1, ?2, ?3) ON CONFLICT(w) DO UPDATE SET code=?2").bind(b.w, c, now()).run();
    return json({ url: "https://t.me/" + env.TG_BOT_NAME + "?start=" + c });
  }
  /* Enviar un archivo (PDF/Excel/CSV de Movimientos) al chat de Telegram vinculado a la wallet: para la app de la wallet, que no deja descargar.
     Límite: 8 MB y 20 envíos por hora por wallet. */
  if (u.pathname === "/alerts/doc") {
    if (!env.TG_BOT_TOKEN) return json({ error: "El bot de Telegram aún no está activo." }, 503);
    const r = await env.DB.prepare("SELECT tg_chat FROM alerts WHERE w=?1").bind(b.w).first();
    if (!r || !r.tg_chat) return json({ error: "Vincula Telegram en Alertas para recibir archivos.", code: "nolink" }, 409);
    const name = String(b.name || "kosmara").replace(/[^\w.\-]/g, "_").slice(0, 80), type = /^(application\/pdf|text\/csv|application\/vnd\.openxmlformats-officedocument\.spreadsheetml\.sheet)/.test(String(b.type || "")) ? String(b.type).split(";")[0] : "application/octet-stream";
    let bytes;
    try { bytes = Uint8Array.from(atob(String(b.data || "")), (c) => c.charCodeAt(0)); } catch (e) { return json({ error: "Archivo no válido" }, 400); }
    if (!bytes.length || bytes.length > 8 * 1024 * 1024) return json({ error: "El archivo es demasiado grande para enviarlo." }, 413);
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS tgdoc (w TEXT, t INTEGER)").run();
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM tgdoc WHERE w=?1 AND t>?2").bind(b.w, now() - 3600).first();
    if (n && n.n >= 20) return json({ error: "Has enviado muchos archivos en la última hora. Espera un poco." }, 429);
    const fd = new FormData();
    fd.append("chat_id", String(r.tg_chat));
    fd.append("caption", "Kosmara · " + name);
    fd.append("document", new Blob([bytes], { type }), name);
    const tr = await fetch("https://api.telegram.org/bot" + env.TG_BOT_TOKEN + "/sendDocument", { method: "POST", body: fd }), tj = await tr.json().catch(() => ({}));
    if (!tj.ok) return json({ error: "Telegram no aceptó el envío. ¿Has bloqueado el bot?" }, 502);
    await env.DB.prepare("INSERT INTO tgdoc (w, t) VALUES (?1, ?2)").bind(b.w, now()).run();
    return json({ ok: true });
  }
  if (u.pathname === "/alerts/prefs") {
    const P = {};
    AL_KEYS.forEach((k) => { P[k] = !!(b.prefs && b.prefs[k]); });
    await env.DB.prepare("INSERT INTO alerts (w, prefs, created) VALUES (?1, ?2, ?3) ON CONFLICT(w) DO UPDATE SET prefs=?2").bind(b.w, JSON.stringify(P), now()).run();
    /* las demás wallets vinculadas al mismo chat usan las mismas preferencias */
    await env.DB.prepare("UPDATE alerts SET prefs=?1 WHERE tg_chat IS NOT NULL AND tg_chat=(SELECT tg_chat FROM alerts WHERE w=?2)").bind(JSON.stringify(P), b.w).run();
    return json({ ok: true });
  }
  if (u.pathname === "/alerts/email") {
    const e = String(b.email || "").trim().toLowerCase();
    if (e && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e)) return json({ error: "Correo no válido" }, 400);
    await env.DB.prepare("INSERT INTO alerts (w, email, created) VALUES (?1, ?2, ?3) ON CONFLICT(w) DO UPDATE SET email=?2").bind(b.w, e || null, now()).run();
    return json({ ok: true });
  }
  /* Añadir otra wallet tuya (Solana o EVM) al mismo chat de Telegram: firman las dos */
  if (u.pathname === "/alerts/link2") {
    const w2 = String(b.w2 || "");
    if (!isW(w2) || w2 === b.w) return json({ error: "Dirección no válida" }, 400);
    if (!(await walletSigned({ w: w2, msg: b.msg2, sig: b.sig2 }, u.pathname))) return json({ error: "Firma de la segunda wallet no válida o caducada. Vuelve a intentarlo." }, 401);
    const r = await env.DB.prepare("SELECT tg_chat, prefs FROM alerts WHERE w=?1").bind(b.w).first();
    if (!r || !r.tg_chat) return json({ error: "Conecta antes Telegram con tu primera wallet." }, 409);
    await env.DB.prepare("INSERT INTO alerts (w, tg_chat, prefs, created) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(w) DO UPDATE SET tg_chat=?2, prefs=?3, code=NULL").bind(w2, r.tg_chat, r.prefs, now()).run();
    try { await tg(env, "sendMessage", { chat_id: r.tg_chat, text: "✅ También recibirás aquí los avisos de " + shortW(w2) + "." }); } catch (e) {}
    return json({ ok: true });
  }
  if (u.pathname === "/alerts/off") {
    const r = await env.DB.prepare("SELECT tg_chat FROM alerts WHERE w=?1").bind(b.w).first();
    await env.DB.prepare("UPDATE alerts SET tg_chat=NULL, code=NULL WHERE w=?1 OR (tg_chat IS NOT NULL AND tg_chat=?2)").bind(b.w, r && r.tg_chat ? r.tg_chat : "-").run();
    if (r && r.tg_chat) try { await tg(env, "sendMessage", { chat_id: r.tg_chat, text: "Has desactivado los avisos de Kosmara para " + shortW(b.w) + "." }); } catch (e) {}
    return json({ ok: true });
  }
  /* Mensajes que recibe el bot de Telegram */
  if (env.TG_SECRET && u.pathname === "/tg/" + env.TG_SECRET) {
    const m = b.message || {}, t = String(m.text || ""), chat = m.chat && m.chat.id;
    const mm = /^\/start\s+([a-z0-9]{6,20})/.exec(t);
    if (chat && mm) {
      const r = await env.DB.prepare("SELECT w FROM alerts WHERE code=?1").bind(mm[1]).first();
      if (r) {
        await env.DB.prepare("UPDATE alerts SET tg_chat=?1, code=NULL WHERE w=?2").bind(String(chat), r.w).run();
        await tg(env, "sendMessage", { chat_id: chat, text: "✅ Avisos de Kosmara activados para " + shortW(r.w) + ".\nPuedes elegir qué avisos quieres en Kosmara → menú → Alertas." });
      } else await tg(env, "sendMessage", { chat_id: chat, text: "Este enlace ha caducado. Vuelve a pulsar «Conectar Telegram» en Kosmara." });
    } else if (chat && /^\/stop/.test(t)) {
      await env.DB.prepare("UPDATE alerts SET tg_chat=NULL WHERE tg_chat=?1").bind(String(chat)).run();
      await tg(env, "sendMessage", { chat_id: chat, text: "Avisos desactivados." });
    } else if (chat) await tg(env, "sendMessage", { chat_id: chat, text: "Soy el bot de avisos de Kosmara. Actívalo desde kosmarafi.github.io → menú → Alertas." });
    return json({ ok: true });
  }
  return null;
}
/* ---------- Avisos automáticos por Telegram (cada hora, dentro del cron) ----------
 * Para quien ha vinculado Telegram en Kosmara → menú → Alertas, según los avisos que tenga marcados:
 *  range: posición de Orca que sale de rango (y cuando vuelve)      · Solana
 *  hf:    salud de préstamo en Aave v3/V4 por debajo de 1,5 (y 1,2)  · EVM
 *  apy:   bajada fuerte del APY de tus depósitos (Aave y Bóvedas Kosmara)
 *  liq:   poca liquidez para retirar de una Bóveda Kosmara
 *  better: otra opción del mismo token y red paga bastante más (máx. 1 aviso por semana)
 *  depeg: una stablecoin se aleja de 1 $ (y cuando vuelve)
 * Plan gratuito de Cloudflare: 50 peticiones por ejecución. Los avisos usan como mucho AL_BUDGET y revisan primero
 * las wallets que hace más tiempo que no se miran (unas 4 por hora). Con el plan de 5 $/mes se puede subir AL_BUDGET. */
const AL_BUDGET = 15, AAVE3 = "https://api.v3.aave.com/graphql", AAVE4 = "https://api.v4.aave.com/graphql", AL_CHAINS = [1, 8453, 42161, 10, 137, 56, 43114];
const AL_CN = { 1: "Ethereum", 8453: "Base", 42161: "Arbitrum", 10: "Optimism", 137: "Polygon", 56: "BNB Chain", 43114: "Avalanche" };
const AL_STB = { "coingecko:usd-coin": "USDC", "coingecko:tether": "USDT", "coingecko:dai": "DAI", "coingecko:usds": "USDS", "coingecko:ethena-usde": "USDe", "coingecko:paypal-usd": "PYUSD", "coingecko:first-digital-usd": "FDUSD" };
const AL_SYM = { So11111111111111111111111111111111111111112: "SOL", EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v: "USDC", Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB: "USDT", JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN: "JUP", mSoLzYCxHdYgdzU16g5QSh3i5K3z3KZK7ytfqcJm7So: "mSOL", J1toso1uCk3RLmjorhTtrVwY9HJ7X8V9yYac6Y7kGCPn: "JitoSOL", "7vfCXTUXx5WJV5JADk17DUJ4ksgau7utNKj4b963voxs": "ETH", "3NZ9JMVBmGAqocybic2c7LQCJScmgsAZ6vQqTDzcqmJh": "WBTC", cbbtcf3aa214zXHbiAZQwf4122FBYbraNdFqgw4iMij: "cbBTC", DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263: "BONK", "27G8MtK7VtTcCHkpASjSDdkWWYfoqT6ggEuKidVJidD4": "JLP" };
const TOKEN_PROG = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA", TOKEN22 = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PE9n8x43ns4kYTd";
const alPct = (x) => (x * 100).toFixed(2).replace(".", ",") + " %", alUsd = (x) => x.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " $";
/* Dirección de la posición de Orca a partir de su NFT (PDA ["position", mint]): sha256 y comprobación de que no está en la curva ed25519 */
const P25519 = (1n << 255n) - 19n;
const D25519 = ((P25519 - 121665n) * mpow(121666n, P25519 - 2n, P25519)) % P25519;
function onCurve(h) { let y = 0n; for (let i = 31; i >= 0; i--) y = (y << 8n) | BigInt(i === 31 ? h[i] & 127 : h[i]); y %= P25519; const y2 = (y * y) % P25519, u = (y2 - 1n + P25519) % P25519, v = (D25519 * y2 + 1n) % P25519, w = (u * mpow(v, P25519 - 2n, P25519)) % P25519; return w === 0n || mpow(w, (P25519 - 1n) / 2n, P25519) === 1n; }
async function pda(seeds, prog) {
  const pb = b58dec(prog), tail = new TextEncoder().encode("ProgramDerivedAddress");
  for (let b = 255; b >= 0; b--) {
    const parts = seeds.concat([new Uint8Array([b]), pb, tail]), n = parts.reduce((s, x) => s + x.length, 0), buf = new Uint8Array(n);
    let o = 0; parts.forEach((x) => { buf.set(x, o); o += x.length; });
    const h = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
    if (!onCurve(h)) return b58(h);
  }
  return null;
}
async function orcaPositions(env, w, use) {
  use();
  const R = await rpcBatch(env, [["getTokenAccountsByOwner", [w, { programId: TOKEN_PROG }, { encoding: "jsonParsed" }]], ["getTokenAccountsByOwner", [w, { programId: TOKEN22 }, { encoding: "jsonParsed" }]]]);
  const mints = [];
  R.forEach((r) => ((r && r.value) || []).forEach((a) => { const i = a.account.data.parsed.info; if (i.tokenAmount && i.tokenAmount.decimals === 0 && i.tokenAmount.amount === "1") mints.push(i.mint); }));
  if (!mints.length) return [];
  const pos = [];
  for (const m of mints.slice(0, 40)) pos.push(await pda([new TextEncoder().encode("position"), b58dec(m)], WHIRLPOOL));
  use();
  const pa = (await rpc(env, "getMultipleAccounts", [pos, { encoding: "base64" }])).value || [];
  const P = [];
  pa.forEach((a, i) => { if (!a || a.owner !== WHIRLPOOL) return; const d = b64(a.data[0]); if (d.length < 96) return; const liq = u128(d, 72); if (liq === 0n) return; P.push({ pos: pos[i], pool: b58(d.slice(8, 40)), lo: i32(d, 88), hi: i32(d, 92) }); });
  if (!P.length) return [];
  const pools = [...new Set(P.map((x) => x.pool))];
  use();
  const wa = (await rpc(env, "getMultipleAccounts", [pools, { encoding: "base64" }])).value || [];
  const W = {};
  pools.forEach((k, i) => { if (!wa[i]) return; const d = b64(wa[i].data[0]); W[k] = { tick: i32(d, 81), a: b58(d.slice(101, 133)), b: b58(d.slice(181, 213)) }; });
  return P.filter((x) => W[x.pool]).map((x) => { const p = W[x.pool]; return Object.assign(x, { tick: p.tick, name: (AL_SYM[p.a] || p.a.slice(0, 4) + "…") + "/" + (AL_SYM[p.b] || p.b.slice(0, 4) + "…"), inr: p.tick >= x.lo && p.tick < x.hi, side: p.tick < x.lo ? "por debajo" : "por encima" }); });
}
async function alSol(env, r, P, M, use) {
  if (!P.range) return;
  const L = await orcaPositions(env, r.w, use), st = r.st.rg || (r.st.rg = {}), seen = {};
  L.forEach((x) => {
    seen[x.pos] = 1;
    const prev = st[x.pos];
    if (!x.inr && prev !== "out") M.push("🔴 Tu posición " + x.name + " en Orca ha salido de rango: el precio está " + x.side + " de tu rango. Mientras esté fuera no genera comisiones. Revísala en Kosmara → Portafolio.");
    if (x.inr && prev === "out") M.push("🟢 Tu posición " + x.name + " en Orca vuelve a estar en rango y genera comisiones otra vez.");
    st[x.pos] = x.inr ? "in" : "out";
  });
  Object.keys(st).forEach((k) => { if (!seen[k]) delete st[k]; });
}
async function gql(url, query) { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query }) }); const j = await r.json(); if (!j.data) throw new Error("gql " + r.status + " " + JSON.stringify(j.errors || j).slice(0, 160)); return j.data; }
async function alEvm(env, r, P, M, G, use) {
  const w = r.w, t = now(), st = r.st;
  /* Mercados de Aave v3 (direcciones y APY de cada reserva): una vez por ejecución */
  if (!G.mk && (P.hf || P.apy || P.better)) { use(); G.mk = ((await gql(AAVE3, "query{markets(request:{chainIds:[" + AL_CHAINS.join(",") + "]}){address name chain{chainId} reserves{underlyingToken{symbol address} supplyInfo{apy{value}} size{usd}}}}")).markets) || []; }
  const MK = G.mk || [];
  if ((P.hf || P.apy || P.better) && MK.length) {
    use();
    const mkl = "[" + MK.map((m) => '{address:"' + m.address + '",chainId:' + m.chain.chainId + "}").join(",") + "]";
    const D0 = await gql(AAVE3, 'query{s:userSupplies(request:{markets:' + mkl + ',user:"' + w + '"}){market{address name chain{chainId}} currency{symbol address} balance{usd} apy{value}} b:userBorrows(request:{markets:' + mkl + ',user:"' + w + '"}){market{address chain{chainId}} debt{usd}}}');
    /* salud solo de los mercados donde tienes deuda (la API admite 10 consultas a la vez) */
    const dk = {};(D0.b || []).forEach((x) => { if (+((x.debt || {}).usd || 0) > 0) dk[x.market.chain.chainId + ":" + x.market.address.toLowerCase()] = 1; });
    const MD = MK.filter((m) => dk[m.chain.chainId + ":" + m.address.toLowerCase()]).slice(0, 10);
    let D = { s: D0.s };
    if (P.hf && MD.length) { use(); D = Object.assign(await gql(AAVE3, "query{" + MD.map((m, i) => "m" + i + ':userMarketState(request:{market:"' + m.address + '",chainId:' + m.chain.chainId + ',user:"' + w + '"}){healthFactor totalDebtBase}').join(" ") + "}"), D); }
    const MKq = MD;
    if (P.hf) { const H = st.hf || (st.hf = {});
      Object.keys(H).forEach((k) => { if (!/^v4:/.test(k) && !dk[k]) delete H[k]; });
      MKq.forEach((m, i) => { const s = D["m" + i] || {}, debt = +s.totalDebtBase || 0, hf = s.healthFactor == null ? null : +s.healthFactor, k = m.chain.chainId + ":" + m.address.toLowerCase(), cn = AL_CN[m.chain.chainId] || "";
        if (!(debt > 0) || hf == null) { delete H[k]; return; }
        const lvl = hf < 1.2 ? 2 : hf < 1.5 ? 1 : 0, prev = H[k] || { l: 0, t: 0 };
        if (lvl > prev.l || (lvl === 2 && t - prev.t > 12 * 3600)) { M.push((lvl === 2 ? "🚨" : "⚠️") + " La salud de tu préstamo en Aave (" + cn + ") es " + hf.toFixed(2).replace(".", ",") + (lvl === 2 ? ": hay riesgo de liquidación. Añade garantía o devuelve parte de la deuda en Kosmara → Préstamos." : ". Por debajo de 1 te liquidan: vigílalo en Kosmara → Préstamos.")); H[k] = { l: lvl, t: t }; }
        else if (lvl === 0 && prev.l > 0 && hf >= 1.6) { M.push("🟢 La salud de tu préstamo en Aave (" + cn + ") ha vuelto a " + hf.toFixed(2).replace(".", ",") + "."); delete H[k]; }
        else if (lvl < prev.l) H[k] = { l: lvl, t: prev.t }; });
    }
    (D.s || []).forEach((x) => { const usd = +((x.balance || {}).usd || 0), apy = +((x.apy || {}).value || 0), c = x.market.chain.chainId, sym = x.currency.symbol, k = c + ":" + x.market.address.toLowerCase() + ":" + x.currency.address.toLowerCase(), cn = AL_CN[c] || "";
      if (!(usd >= 10)) return;
      if (P.apy) { const A = st.ab || (st.ab = {}), b = A[k];
        if (!b) A[k] = { a: apy, t: t };
        else if (t - b.t >= DAY) { if (apy < b.a * 0.7 && b.a - apy >= 0.01) M.push("📉 El APY de tu depósito de " + sym + " en Aave (" + cn + ") ha bajado de " + alPct(b.a) + " a " + alPct(apy) + "."); A[k] = { a: apy, t: t }; } }
      if (P.better) alBetter(st, M, k, sym, x.currency.address, c, apy, "Aave (" + cn + ")", G, x.market.address); });
  }
  /* Aave V4 (salud de los préstamos) */
  if (P.hf) {
    try { use(); const D4 = await gql(AAVE4, 'query{userPositions(request:{user:"' + w + '",filter:{chainIds:[1]}}){spoke{address displayName chain{chainId}} totalDebt{current{value}} healthFactor{current}}}'), H = st.hf || (st.hf = {});
      (D4.userPositions || []).forEach((p) => { const debt = +((p.totalDebt || {}).current || {}).value || 0, hf = p.healthFactor && p.healthFactor.current != null ? +p.healthFactor.current : null, k = "v4:" + p.spoke.address.toLowerCase();
        if (!(debt > 0) || hf == null) { delete H[k]; return; }
        const lvl = hf < 1.2 ? 2 : hf < 1.5 ? 1 : 0, prev = H[k] || { l: 0, t: 0 };
        if (lvl > prev.l || (lvl === 2 && t - prev.t > 12 * 3600)) { M.push((lvl === 2 ? "🚨" : "⚠️") + " La salud de tu préstamo en Aave V4 (" + (p.spoke.displayName || "Ethereum") + ") es " + hf.toFixed(2).replace(".", ",") + "."); H[k] = { l: lvl, t: t }; }
        else if (lvl === 0 && prev.l > 0 && hf >= 1.6) { M.push("🟢 La salud de tu préstamo en Aave V4 ha vuelto a " + hf.toFixed(2).replace(".", ",") + "."); delete H[k]; } else if (lvl < prev.l) H[k] = { l: lvl, t: prev.t }; });
    } catch (e) {}
  }
  /* Bóvedas Kosmara: lo que tienes, lo que puedes retirar ahora y el precio por participación (para el APY) */
  if (P.apy || P.liq || P.better) {
    if (!G.kz) { use(); G.kz = await kzVaults(env); }
    for (const v of G.kz) {
      use();
      const pad = (a) => a.slice(2).toLowerCase().padStart(64, "0"), R = await evmBatch(v.rpc, [{ to: v.vault, data: "0x70a08231" + pad(w) }, { to: v.vault, data: "0xce96cb77" + pad(w) }, { to: v.vault, data: "0x07a2d13a" + (10n ** 18n).toString(16).padStart(64, "0") }, { to: v.vault, data: "0x313ce567" }]);
      const sh = R[0] || 0n, mw = Number(R[1] || 0n) / 10 ** v.dec, sdec = Number(R[3] || 18n), pps = Number(R[2] || 0n) / 10 ** v.dec, assets = (Number(sh) / 10 ** sdec) * pps * 10 ** (18 - sdec), k = "kz:" + v.chain + ":" + v.vault.toLowerCase(), cn = AL_CN[v.chain] || "", sym = v.sym || "USDC";
      const ap = await kzApy(env, G, v, pps);
      if (!(assets >= 10)) continue;
      if (P.liq) { const Lq = st.lq || (st.lq = {});
        if (mw < assets * 0.9) { if (!Lq[k] || t - Lq[k] > 12 * 3600) { M.push("⚠️ Ahora mismo solo puedes retirar " + alUsd(mw) + " de tus " + alUsd(assets) + " en la Bóveda Kosmara (" + cn + "): los mercados de Morpho están muy usados. Suele resolverse en unas horas."); Lq[k] = t; } }
        else if (Lq[k]) { M.push("🟢 Ya puedes retirar todo de la Bóveda Kosmara (" + cn + ")."); delete Lq[k]; } }
      if (P.apy && ap.d1 != null && ap.d7 != null) { const A = st.ka || (st.ka = {});
        if (ap.d1 < ap.d7 * 0.7 && ap.d7 - ap.d1 >= 0.01 && (!A[k] || t - A[k] > 2 * DAY)) { M.push("📉 El APY de la Bóveda Kosmara (" + cn + ") ha bajado: últimas 24 h " + alPct(ap.d1) + " frente a " + alPct(ap.d7) + " de media en la semana."); A[k] = t; } }
      if (P.better && ap.d7 != null) alBetter(st, M, k, sym, v.asset, v.chain, ap.d7, "la Bóveda Kosmara (" + cn + ")", G, null);
    }
  }
}
/* APY de una Bóveda Kosmara a partir de cómo sube el precio por participación (se guarda una muestra al día) */
async function kzApy(env, G, v, pps) {
  const k = "pps:" + v.chain + ":" + v.vault.toLowerCase();
  if (!G[k]) { const r = await env.DB.prepare("SELECT v FROM al_state WHERE k=?1").bind(k).first(); G[k] = r ? JSON.parse(r.v) : []; }
  const H = G[k], t = now();
  if (pps > 0 && (!H.length || t - H[H.length - 1][0] >= 20 * 3600)) { H.push([t, pps]); while (H.length > 10) H.shift(); await env.DB.prepare("INSERT INTO al_state (k, v) VALUES (?1, ?2) ON CONFLICT(k) DO UPDATE SET v=?2").bind(k, JSON.stringify(H)).run(); }
  const ap = (a, b) => (b[1] > 0 && a[1] > 0 && b[0] > a[0] ? Math.pow(b[1] / a[1], (365 * DAY) / (b[0] - a[0])) - 1 : null), n = H.length;
  return { d1: n >= 2 ? ap(H[n - 2], H[n - 1]) : null, d7: n >= 3 ? ap(H[Math.max(0, n - 8)], H[n - 1]) : null };
}
/* «Hay una opción mejor»: mismo token y misma red, con al menos 5 M$ depositados y 1,5 puntos más de APY. Máximo un aviso por semana y depósito. */
function alBetter(st, M, k, sym, asset, chain, apy, here, G, skipMarket) {
  const B = st.bt || (st.bt = {}), t = now();
  if (B[k] && t - B[k] < 7 * DAY) return;
  let best = null;
  (G.mk || []).forEach((m) => { if (m.chain.chainId !== chain || (skipMarket && m.address.toLowerCase() === skipMarket.toLowerCase())) return;
    (m.reserves || []).forEach((rv) => { if (String(rv.underlyingToken.address).toLowerCase() !== String(asset).toLowerCase()) return; const a = +((rv.supplyInfo || {}).apy || {}).value || 0, sz = +((rv.size || {}).usd || 0);
      if (sz >= 5e6 && (!best || a > best.a)) best = { a: a, name: "Aave (" + (AL_CN[chain] || "") + (m.name && !/^AaveV3(Base|Arbitrum|Optimism|Polygon|BNB|Avalanche|Ethereum)?$/.test(m.name) ? " · " + m.name.replace(/^AaveV3/, "") : "") + ")" }; }); });
  Object.keys(G).forEach((gk) => { if (!/^pps:/.test(gk)) return; const [, c, va] = gk.split(":"); if (+c !== chain || ("kz:" + c + ":" + va) === k) return; });
  if (best && best.a >= apy + 0.015) { M.push("💡 Tu " + sym + " en " + here + " rinde " + alPct(apy) + ". En " + best.name + " está al " + alPct(best.a) + ". Puedes moverlo en Kosmara → Portafolio → Mover."); B[k] = t; }
}
async function alertsCron(env) {
  if (!env.TG_BOT_TOKEN) return { skipped: "sin bot" };
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS al_state (k TEXT PRIMARY KEY, v TEXT)").run();
  const { results } = await env.DB.prepare("SELECT w, tg_chat, prefs, last FROM alerts WHERE tg_chat IS NOT NULL").all();
  if (!results.length) return { wallets: 0 };
  let left = AL_BUDGET;
  const use = () => { if (left <= 0) throw new Error("budget"); left--; }, G = {}, out = { wallets: 0, sent: 0 };
  const L = results.map((r) => { let st = {}; try { st = JSON.parse(r.last || "{}") || {}; } catch (e) {} let p = null; try { p = JSON.parse(r.prefs || "null"); } catch (e) {} const P = {}; AL_KEYS.forEach((k) => { P[k] = !p || p[k] !== false; }); return { w: r.w, chat: r.tg_chat, st, P }; }).sort((a, b) => (a.st.t || 0) - (b.st.t || 0));
  /* stablecoins: una consulta por ejecución para todos */
  let DP = null;
  if (L.some((r) => r.P.depeg)) { try { use(); const j = await (await fetch("https://coins.llama.fi/prices/current/" + Object.keys(AL_STB).join(","))).json(); DP = {}; Object.keys(AL_STB).forEach((k) => { const c = (j.coins || {})[k]; if (c && c.price) DP[AL_STB[k]] = c.price; }); } catch (e) {} }
  for (const r of L) {
    if (left < 2) break;
    const M = [];
    try { if (isEvm(r.w)) await alEvm(env, r, r.P, M, G, use); else await alSol(env, r, r.P, M, use); } catch (e) { if (String(e && e.message) === "budget") break; (out.err || (out.err = [])).push(shortW(r.w) + ": " + String((e && e.message) || e).slice(0, 120)); }
    if (r.P.depeg && DP) { const S = r.st.dp || (r.st.dp = {});
      Object.keys(DP).forEach((s) => { const p = DP[s], off = Math.abs(p - 1);
        if (off >= 0.015 && !S[s]) { M.push("⚠️ " + s + " cotiza a " + p.toFixed(3).replace(".", ",") + " $ (" + (p < 1 ? "−" : "+") + (off * 100).toFixed(1).replace(".", ",") + " %). Si tienes " + s + " en pools, bóvedas o préstamos, revísalo en Kosmara."); S[s] = 1; }
        else if (off <= 0.005 && S[s]) { M.push("🟢 " + s + " ha vuelto a cotizar a 1 $."); delete S[s]; } }); }
    r.st.t = now();
    if (M.length) { try { use(); await tg(env, "sendMessage", { chat_id: r.chat, text: "Kosmara · avisos para " + shortW(r.w) + "\n\n" + M.join("\n\n"), disable_web_page_preview: true }); out.sent++; } catch (e) {} }
    await env.DB.prepare("UPDATE alerts SET last=?1 WHERE w=?2").bind(JSON.stringify(r.st), r.w).run();
    out.wallets++;
  }
  out.left = left;
  return out;
}
/* ---------- API para la web ---------- */
const TOTAL = "(swap+lp+refp)";
async function api(req, env) {
  const u = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204 });
  if (u.pathname.startsWith("/alerts/") || u.pathname.startsWith("/tg/")) {
    const r = await alertsApi(req, env, u);
    if (r) return r;
  }
  /* Cotizaciones de Relay con la clave de Kosmara (secreto RELAY_API_KEY) y la comisión de Kosmara (0,2 %).
     Solo se aceptan los campos que usa la web; la comisión y la clave las pone el worker, nunca la web. */
  if (u.pathname === "/relay/quote" && req.method === "POST") {
    if (!env.RELAY_API_KEY) return json({ message: "Falta RELAY_API_KEY" }, 503);
    let b = {};
    try { b = await req.json(); } catch (e) {}
    const K = ["user", "originChainId", "destinationChainId", "originCurrency", "destinationCurrency", "amount", "tradeType", "recipient", "txs", "slippageTolerance", "refundTo", "topupGas", "topupGasAmount"], q = {};
    K.forEach((k) => { if (b[k] != null) q[k] = b[k]; });
    if (!q.user || !q.originChainId || !q.destinationChainId || !/^\d+$/.test(String(q.amount || "")) || !/^(EXACT_INPUT|EXACT_OUTPUT)$/.test(String(q.tradeType || ""))) return json({ message: "Petición no válida" }, 400);
    if (q.txs && (!Array.isArray(q.txs) || q.txs.length > 6)) return json({ message: "Petición no válida" }, 400);
    if (q.topupGas != null) q.topupGas = q.topupGas === true;
    if (q.topupGasAmount != null && !(/^\d+$/.test(String(q.topupGasAmount)) && +q.topupGasAmount <= 3000000)) return json({ message: "Petición no válida" }, 400);
    q.appFees = [{ recipient: RELAY_FEE_TO, fee: String(RELAY_FEE_BPS) }];
    const r = await fetch("https://api.relay.link/quote/v3", { method: "POST", headers: { "content-type": "application/json", "x-api-key": String(env.RELAY_API_KEY).trim() }, body: JSON.stringify(q) });
    return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
  }
  if (u.pathname === "/admin/alerts") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    return json(await alertsCron(env));
  }
  if (u.pathname === "/admin/tgsetup") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    if (!env.TG_SECRET) return json({ error: "Falta TG_SECRET" }, 400);
    return json(await tg(env, "setWebhook", { url: u.origin + "/tg/" + env.TG_SECRET, allowed_updates: ["message"] }));
  }
  if (u.pathname === "/register" && req.method === "POST") {
    let b = {};
    try {
      b = await req.json();
    } catch (e) {}
    if (!isAddr(b.w)) return json({ error: "Dirección no válida" }, 400);
    b.w = normW(b.w);
    const ref = isAddr(b.ref) && normW(b.ref) !== b.w ? normW(b.ref) : null;
    await env.DB.prepare("INSERT OR IGNORE INTO wallets (w, ref, created) VALUES (?1, ?2, ?3)").bind(b.w, ref, now()).run();
    if (isEvm(b.w)) await env.DB.prepare("INSERT OR IGNORE INTO vault (w, last_acc) VALUES (?1, ?2)").bind(b.w, now()).run();
    return json({ ok: true });
  }
  if (u.pathname === "/me") {
    const w = normW(u.searchParams.get("w"));
    if (!isAddr(w)) return json({ error: "Dirección no válida" }, 400);
    const r = await env.DB.prepare(`SELECT w, swap, lp, refp, ${TOTAL} AS total, flagged, created FROM wallets WHERE w=?1`).bind(w).first();
    if (!r) return json({ registered: false });
    const rank = await env.DB.prepare(`SELECT COUNT(*) AS n FROM wallets WHERE flagged=0 AND ${TOTAL} > ?1`).bind(r.total).first();
    const inv = await env.DB.prepare("SELECT COUNT(*) AS n FROM wallets WHERE ref=?1").bind(w).first();
    const pos = await env.DB.prepare("SELECT pos, usd, in_range, pts, opened FROM positions WHERE w=?1 AND closed=0").bind(w).all();
    const vault = isEvm(w) ? await env.DB.prepare("SELECT usd, pts FROM vault WHERE w=?1").bind(w).first() : null;
    return json({ registered: true, vault, total: r.total, swap: r.swap, lp: r.lp, ref: r.refp, flagged: !!r.flagged, rank: r.total > 0 ? rank.n + 1 : null, invited: inv.n, positions: pos.results, season: { n: 1, start: env.SEASON_START || "2026-12-09" } });
  }
  if (u.pathname === "/top") {
    const { results } = await env.DB.prepare(`SELECT w, ${TOTAL} AS total FROM wallets WHERE flagged=0 AND ${TOTAL} > 0 ORDER BY total DESC LIMIT 20`).all();
    const s = await env.DB.prepare(`SELECT COUNT(*) AS n, COALESCE(SUM(${TOTAL}),0) AS pts FROM wallets WHERE flagged=0`).first();
    return json({ top: results, wallets: s.n, points: s.pts });
  }
  if (u.pathname === "/admin/flag") {
    if (!env.ADMIN_KEY || (u.searchParams.get("key") || req.headers.get("x-admin-key")) !== env.ADMIN_KEY) return json({ error: "No autorizado" }, 401);
    const w = normW(u.searchParams.get("w")), on = u.searchParams.get("on") !== "0";
    if (!isAddr(w)) return json({ error: "Dirección no válida" }, 400);
    await env.DB.prepare("UPDATE wallets SET flagged=?1 WHERE w=?2").bind(on ? 1 : 0, w).run();
    return json({ ok: true, w, flagged: on });
  }
  return json({ ok: true, service: "kosmara-points" });
}

export default {
  async fetch(req, env) {
    try {
      return cors(env, await api(req, env));
    } catch (e) {
      return cors(env, json({ error: String((e && e.message) || e) }, 500));
    }
  },
  async scheduled(ev, env, ctx) {
    ctx.waitUntil(cron(env));
  },
};
