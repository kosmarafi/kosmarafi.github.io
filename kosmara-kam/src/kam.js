// Kosmara · Kamino Liquidity (vaults automáticos de liquidez concentrada).
// Prepara las instrucciones de depositar (con los dos tokens) y retirar, en el formato JSON de Jupiter
// ({programId, accounts:[{pubkey,isSigner,isWritable}], data base64}); la web arma la transacción, la simula,
// la firma con la wallet (junto con los cambios de Jupiter si hay autoswap) y la envía.
import "./buffer-shim.js";
import { address, createSolanaRpc, createNoopSigner, getProgramDerivedAddress, getAddressEncoder } from "@solana/kit";
import { Kamino } from "@kamino-finance/kliquidity-sdk";
import Decimal from "decimal.js";

const TOKEN = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const ATA = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";
const SYS = "11111111111111111111111111111111";
const WSOL = "So11111111111111111111111111111111111111112";
const C = {};
const enc = getAddressEncoder();

function client(url) {
  if (!C[url]) { const rpc = createSolanaRpc(url); C[url] = { rpc, k: new Kamino("mainnet-beta", rpc) }; }
  return C[url];
}
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { const r = atob(s), u = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) u[i] = r.charCodeAt(i); return u; };
const toJson = (ix) => ({
  programId: String(ix.programAddress),
  accounts: (ix.accounts || []).map((a) => ({ pubkey: String(a.address), isSigner: a.role >= 2, isWritable: (a.role & 1) === 1 })),
  data: b64(ix.data ? new Uint8Array(ix.data) : new Uint8Array()),
});
async function ataOf(owner, mint, prog) {
  const [pda] = await getProgramDerivedAddress({ programAddress: address(ATA), seeds: [enc.encode(address(owner)), enc.encode(address(prog)), enc.encode(address(mint))] });
  return String(pda);
}
const ataIx = (payer, ata, owner, mint, prog) => ({
  programId: ATA,
  accounts: [
    { pubkey: payer, isSigner: true, isWritable: true }, { pubkey: ata, isSigner: false, isWritable: true },
    { pubkey: owner, isSigner: false, isWritable: false }, { pubkey: mint, isSigner: false, isWritable: false },
    { pubkey: SYS, isSigner: false, isWritable: false }, { pubkey: prog, isSigner: false, isWritable: false },
  ],
  data: b64(Uint8Array.of(1)),
});
const u64 = (n) => { const d = new Uint8Array(8); new DataView(d.buffer).setBigUint64(0, BigInt(n), true); return d; };
const wrapIxs = (owner, ata, lamports) => [
  { programId: SYS, accounts: [{ pubkey: owner, isSigner: true, isWritable: true }, { pubkey: ata, isSigner: false, isWritable: true }], data: b64(Uint8Array.of(2, 0, 0, 0, ...u64(lamports))) },
  { programId: TOKEN, accounts: [{ pubkey: ata, isSigner: false, isWritable: true }], data: b64(Uint8Array.of(17)) },
];
const closeIx = (owner, ata) => ({ programId: TOKEN, accounts: [{ pubkey: ata, isSigner: false, isWritable: true }, { pubkey: owner, isSigner: false, isWritable: true }, { pubkey: owner, isSigner: true, isWritable: false }], data: b64(Uint8Array.of(9)) });

/** Estrategia + mints (programa de token y decimales leídos de la cadena) */
async function load(o) {
  const { rpc, k } = client(o.rpc);
  const r = (await k.getStrategiesWithAddresses([address(o.strategy)]))[0];
  if (!r || !r.strategy) throw new Error("Kamino: no se encontró este vault automático");
  const s = r.strategy, mA = String(s.tokenAMint), mB = String(s.tokenBMint), mS = String(s.sharesMint);
  const acc = (await rpc.getMultipleAccounts([address(mA), address(mB), address(mS)], { encoding: "base64" }).send()).value;
  const meta = acc.map((a) => { const d = a ? unb64(a.data[0]) : new Uint8Array(45); return { prog: a ? String(a.owner) : TOKEN, dec: d[44] }; });
  return { rpc, k, sw: { address: address(o.strategy), strategy: s }, s, mA, mB, mS, A: meta[0], B: meta[1], S: meta[2] };
}
/** Tablas de direcciones: el conjunto mínimo que da la API de Kamino; si no responde, la tabla de la propia estrategia. */
async function luts(ixs, s) {
  const set = new Set();
  ixs.forEach((ix) => { set.add(ix.programId); ix.accounts.forEach((a) => set.add(a.pubkey)); });
  // Directo a Kamino; si el navegador no lo deja (CORS), por el worker de Kosmara.
  for (const url of ["https://api.kamino.finance/luts/find-minimal", "https://kosmara-points.kosmarafi.workers.dev/kam/luts"]) {
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ addresses: [...set] }) });
      if (r.ok) { const j = await r.json(); const L = j.lutAddresses || j.luts || j; if (Array.isArray(L) && L.length) return L.map(String); }
    } catch (e) {}
  }
  const own = s && s.strategyLookupTable ? String(s.strategyLookupTable) : "";
  return own && own !== SYS ? [own] : [];
}

async function info(o) {
  const L = await load(o);
  return { mA: L.mA, mB: L.mB, mS: L.mS, decA: L.A.dec, decB: L.B.dec, decS: L.S.dec };
}

/** Depositar con los dos tokens. o = { rpc, owner, strategy, amountA, amountB } (cantidades en unidades del token) */
async function buildDeposit(o) {
  const L = await load(o), owner = String(o.owner), signer = createNoopSigner(address(owner));
  const aA = await ataOf(owner, L.mA, L.A.prog), aB = await ataOf(owner, L.mB, L.B.prog), aS = await ataOf(owner, L.mS, L.S.prog);
  const pre = [ataIx(owner, aA, owner, L.mA, L.A.prog), ataIx(owner, aB, owner, L.mB, L.B.prog), ataIx(owner, aS, owner, L.mS, L.S.prog)], post = [];
  const A = new Decimal(String(o.amountA || 0)).toDecimalPlaces(L.A.dec, Decimal.ROUND_DOWN), B = new Decimal(String(o.amountB || 0)).toDecimalPlaces(L.B.dec, Decimal.ROUND_DOWN);
  if (L.mA === WSOL && A.gt(0)) { pre.push(...wrapIxs(owner, aA, A.mul(1e9).ceil().toFixed(0))); post.push(closeIx(owner, aA)); }
  if (L.mB === WSOL && B.gt(0)) { pre.push(...wrapIxs(owner, aB, B.mul(1e9).ceil().toFixed(0))); post.push(closeIx(owner, aB)); }
  const dep = await L.k.deposit(L.sw, A, B, signer);
  const ixs = pre.concat((Array.isArray(dep) ? dep : [dep]).map(toJson), post);
  return { ixs, luts: await luts(ixs, L.s), decA: L.A.dec, decB: L.B.dec };
}

/** Participaciones (shares) de la wallet en este vault */
async function shares(o) {
  const L = await load(o), aS = await ataOf(String(o.owner), L.mS, L.S.prog);
  try { const b = (await L.rpc.getTokenAccountBalance(address(aS)).send()).value; return { shares: Number(b.uiAmountString || 0), mS: L.mS, decS: L.S.dec }; }
  catch (e) { return { shares: 0, mS: L.mS, decS: L.S.dec }; }
}

/** Retirar un % de las participaciones. o = { rpc, owner, strategy, pct } */
async function buildWithdraw(o) {
  const L = await load(o), owner = String(o.owner), signer = createNoopSigner(address(owner));
  const aA = await ataOf(owner, L.mA, L.A.prog), aB = await ataOf(owner, L.mB, L.B.prog), aS = await ataOf(owner, L.mS, L.S.prog);
  let bundle;
  if (o.pct >= 100) bundle = await L.k.withdrawAllShares(L.sw, signer);
  else {
    const b = (await L.rpc.getTokenAccountBalance(address(aS)).send()).value;
    const sh = new Decimal(String(b.uiAmountString || 0)).mul(o.pct).div(100).toDecimalPlaces(L.S.dec, Decimal.ROUND_DOWN);
    if (!sh.gt(0)) throw new Error("No tienes participaciones en este vault (si las tienes en staking en Kamino, retíralas allí primero).");
    bundle = await L.k.withdrawShares(L.sw, sh, signer);
  }
  if (!bundle) throw new Error("No tienes participaciones en este vault (si las tienes en staking en Kamino, retíralas allí primero).");
  const list = [].concat(bundle.prerequisiteIxs || [], bundle.withdrawIx ? [bundle.withdrawIx] : [], bundle.closeSharesAtaIx ? [bundle.closeSharesAtaIx] : []);
  const flat = Array.isArray(bundle) ? bundle : list;
  const ixs = [ataIx(owner, aA, owner, L.mA, L.A.prog), ataIx(owner, aB, owner, L.mB, L.B.prog)].concat(flat.map(toJson));
  if (L.mA === WSOL) ixs.push(closeIx(owner, aA));
  if (L.mB === WSOL) ixs.push(closeIx(owner, aB));
  return { ixs, luts: await luts(ixs, L.s) };
}

window.kzKam = { ready: true, version: "0.1.0", info, buildDeposit, buildWithdraw, shares };
