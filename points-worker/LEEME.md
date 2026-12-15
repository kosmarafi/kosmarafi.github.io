# Contador de puntos de Kosmara

Pequeño servidor gratuito (Cloudflare Workers + base de datos D1) que cuenta los puntos de la Temporada 1. Lee la cadena con Helius y la web solo muestra lo que guarda.

Las operaciones de Kosmara ya llevan la marca «kosmara» en la cadena desde el 9-12-2026, así que los puntos cuentan desde ese día aunque el contador se active después.

## Qué puntúa (v1)

- **Swaps** desde Kosmara (Solana): 1 punto por dólar. Mínimo 10 $ por swap y máximo 5.000 puntos de swaps al día por wallet. El volumen sale de la comisión del 0,2 % que llega a la cuenta KOSMARA SOL.
- **Posiciones de Orca** abiertas desde Kosmara: 1 punto por cada 10 $ y día, ×2 si está en rango, ×1,5 desde los 30 días. Mínimo 20 $ por posición.
- **Bóvedas Kosmara** (una por red; ahora Base): 1 punto por cada 10 $ y día con **×2**, mínimo 20 $. Cuenta para la wallet EVM conectada en Kosmara (se inscribe sola al abrir Puntos) y empieza a contar desde que se inscribe.
- **Referidos**: quien invita recibe el 10 % de los puntos de sus invitados (enlace `https://kosmarafi.github.io/?ref=TU_DIRECCION`).

Pendiente: otras bóvedas, préstamos, Raydium/Meteora.

## Pasos (una vez, unos 15 minutos)

1. **Helius:** en dashboard.helius.dev crea una clave API nueva **sin restricción de dominio** (la de la web solo funciona desde kosmarafi.github.io). Copia la URL del RPC (`https://mainnet.helius-rpc.com/?api-key=...`).
2. **Base de datos:** en Cloudflare → Storage & Databases → D1 → Create database → nombre `kosmara-points`. Entra en ella, pestaña *Console*, pega el contenido de `schema.sql` y pulsa *Execute*.
3. **Worker:** Workers & Pages → Create → Worker → nombre `kosmara-points` → Deploy. Luego *Edit code*, borra lo que haya, pega `worker.js` y *Deploy*.
4. **Enlazar la base de datos:** en el Worker → Settings → Bindings → Add → D1 database → nombre de variable `DB` → base de datos `kosmara-points`.
5. **Variables** (Settings → Variables and Secrets):
   - `HELIUS_RPC` (tipo *Secret*): la URL del paso 1.
   - `ADMIN_KEY` (tipo *Secret*): una clave larga inventada, para excluir wallets tramposas.
   - `ALLOWED_ORIGIN`: `https://kosmarafi.github.io`
   - `SEASON_START`: `2026-12-09`
6. **Programar:** Settings → Trigger Events → Add → Cron Triggers → `0 * * * *` (cada hora).
7. Pásale a Claude la URL del Worker (algo como `https://kosmara-points.<tu-usuario>.workers.dev`) para activarlo en la burbuja de Puntos.

## Mantenimiento

- Excluir una wallet: abre `https://TU-WORKER/admin/flag?w=DIRECCION&key=TU_ADMIN_KEY` (con `&on=0` la vuelves a incluir).
- Ver la clasificación: `https://TU-WORKER/top`.
- Plan gratuito: revisa 12 wallets por hora y 100 posiciones por pasada. Con muchos usuarios, sube `WALLETS_PER_RUN` y pasa al plan de pago de Workers (5 $/mes).
- Nunca pegues las claves en el chat: van solo en Cloudflare.

## Alertas por Telegram (cuando quieras activarlas)

1. En Telegram abre **@BotFather** → `/newbot` → nombre `Kosmara Alertas` → usuario que acabe en `bot` (p. ej. `KosmaraAlertsBot`). Te da un **token**: no lo pegues en el chat.
2. En la base de datos D1 → *Console*: pega el bloque `-- Alertas` del final de `schema.sql` y *Execute*.
3. En el Worker pega el `worker.js` nuevo y *Deploy*.
4. Variables del Worker:
   - `TG_BOT_TOKEN` (*Secret*): el token de BotFather.
   - `TG_BOT_NAME`: el usuario del bot sin @ (p. ej. `KosmaraAlertsBot`).
   - `TG_SECRET` (*Secret*): un texto largo inventado (solo letras y números).
5. Abre una vez `https://TU-WORKER/admin/tgsetup?key=TU_ADMIN_KEY`: debe responder `"ok": true`.
6. En Kosmara → menú → Alertas → «Conectar Telegram».

## Onramper (comprar con tarjeta o banco)

1. Date de alta como partner en Onramper y copia tu clave pública `pk_prod_…`; Claude la pone en `ONR_KEY` de index.html.
2. En el panel de Onramper fija tu comisión de partner (margen) y crea la clave de firma Ed25519.
3. En el Worker `kosmara-points` → Settings → Variables, añade el secreto `ONRAMPER_SIGN_KEY` con la clave privada en PEM (`-----BEGIN PRIVATE KEY-----…`).
4. Vuelve a desplegar el Worker con este `worker.js` (incluye la ruta `/onramp/sign`). Sin ese secreto, el widget funciona igual pero el usuario pega su dirección a mano.

## Bóveda Kosmara ×2 (actualización)

1. D1 → *Console*: pega el bloque `-- Bóveda Kosmara` del final de `schema.sql` y *Execute*.
2. Worker → *Edit code*: pega el `worker.js` nuevo y *Deploy*.
3. Para añadir una Bóveda Kosmara en otra red, basta con añadirla a `kz-vaults.json` (en la raíz de la web). El Worker la lee de ahí; no hace falta volver a pegarlo.
