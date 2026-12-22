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

## Bóveda Kosmara ×2 (actualización)

1. D1 → *Console*: pega el bloque `-- Bóveda Kosmara` del final de `schema.sql` y *Execute*.
2. Worker → *Edit code*: pega el `worker.js` nuevo y *Deploy*.
3. Para añadir una Bóveda Kosmara en otra red, basta con añadirla a `kz-vaults.json` (en la raíz de la web). El Worker la lee de ahí; no hace falta volver a pegarlo.


## Archivos de Movimientos por Telegram
Dentro de la app de una wallet (Phantom…), que no deja descargar, Excel/CSV/PDF de «Movimientos» se envían al chat de Telegram vinculado a la wallet (menú Alertas) con `POST /alerts/doc` (firma de la wallet, máx. 8 MB y 20 envíos por hora). Necesita el bot activo (TG_BOT_TOKEN). La tabla `tgdoc` se crea sola. Si el bot no está o la wallet no está vinculada, la web abre el navegador del móvil, que descarga el archivo solo.

## Avisos automáticos
Con el bot activo, se revisa a quien ha vinculado Telegram (menú Alertas) según los avisos marcados:
- **Pool fuera de rango**: Orca, Raydium (CLMM) y Meteora (DLMM) de la wallet de Solana (avisa al salir y al volver).
- **Salud del préstamo**: Aave v3 (todas las redes), Aave V4, Spark, Compound v3 (Ethereum, Base, Arbitrum, Optimism, Polygon), Morpho (Ethereum y Base), Kamino y Jupiter Lend. Avisa por debajo de 1,5 y, con riesgo de liquidación, por debajo de 1,2 (repite cada 12 h si sigue así); y cuando vuelve a 1,6.
- **Bajada del APY**: depósitos en Aave y en Jupiter Earn (día a día, si cae un 30 % y al menos 1 punto) y Bóvedas Kosmara (últimas 24 h frente a la semana).
- **Poca liquidez**: si de una Bóveda Kosmara no puedes retirar al menos el 90 % de lo tuyo.
- **Hay algo mejor**: misma moneda y red, al menos 5 M$ depositados y 1,5 puntos más (como mucho 1 aviso por semana).
- **Stablecoin desanclada**: USDC, USDT, DAI, USDS, USDe, PYUSD o FDUSD a más de un 1,5 % de 1 $ (y cuando vuelve).

**Activador propio (recomendado):** en Cloudflare → el worker → Settings → Triggers → Cron Triggers → **Add** → escribe exactamente `*/20 * * * *` → Guardar.
Cada 20 minutos revisa avisos con su propio límite (44 peticiones, unas 3–4 wallets por vez, empezando por las que hace más que no se miran). Sin él, la tarea horaria los revisa con 15 peticiones.
Lanzarlo a mano: `/admin/alerts?key=ADMIN_KEY` (devuelve cuántas wallets ha mirado y cuántos mensajes ha enviado).

## Avisos por correo (preparado, apagado)
Cuando haya dominio propio: crea cuenta en Resend, verifica el dominio y añade en el worker
- `RESEND_API_KEY` (secreto) y `MAIL_FROM` (variable, p. ej. `Kosmara <avisos@tudominio.com>`).
Al guardar un correo en Alertas se envía un enlace de confirmación; solo los correos confirmados reciben avisos.

## Puntos v2 (22-12-2026)
- Posiciones de Orca, Raydium y Meteora abiertas desde Kosmara (marca Memo): 1 punto por 10 $ y día, ×2 en rango, ×1,5 desde 30 días.
- Bóvedas de otros y préstamos hechos desde Kosmara: 1 punto por 10 $ y día sobre lo que entró desde Kosmara (calculado por la comisión) y sigue dentro; préstamos solo con salud ≥ 1,3. Solana: Jupiter Earn y Jupiter Lend. EVM: Aave, Morpho y Spark.
- Swaps en redes EVM: la web avisa a POST /ev con cada transacción confirmada y el worker comprueba en la cadena la comisión pagada a 0xFB6d…a154.
- Wallets EVM: POST /link para vincular la wallet de Solana donde llegará el KORA (firman las dos).
- Las tablas y columnas nuevas (holds, positions.dex, wallets.sol) se crean solas.
- Lo que entra por Relay (pagar con cualquier token o red) también suma: la web manda el número de operación a POST /rl y el worker la comprueba en Relay (GET /requests/v3 con RELAY_API_KEY): tiene que haber terminado y llevar la comisión de Kosmara.
- Posiciones de liquidez EVM (Uniswap v3, PancakeSwap v3, Sushi, Aerodrome, Velodrome y Aero): se apuntan con la transacción que crea el NFT (POST /ev) y suman como las de Solana. Se revisan en el activador de cada 20 minutos.

## Loops en redes EVM (Morpho + 0x)
Secreto nuevo `ZEROX_API_KEY` (clave gratuita de https://dashboard.0x.org). El worker la usa en GET /zx/quote para cotizar el cambio de los loops de Morpho
(contrato oficial ZeroExLeverageBundlesV1) y añade la comisión de Kosmara (0,2 % del cambio, a 0xFB6d…a154).

## Cifras (volumen y comisiones) y creadores
- Cifras de Kosmara: abre en el navegador `https://kosmara-points.kosmarafi.workers.dev/admin/stats?key=TU_ADMIN_KEY` (tabla) — total, por tipo, por día y por creador.
- Dar de alta un creador: `/admin/creator?key=TU_ADMIN_KEY&code=juancripto&w=WALLET_DEL_CREADOR&name=Juan` (opcional `&pct=0.25&days=365`). Su enlace: `https://kosmarafi.github.io/?ref=juancripto`.
- Apuntar un pago hecho: `/admin/creator?key=TU_ADMIN_KEY&code=juancripto&paid=50`. Borrar: `&delete=1`.
- El creador ve su panel en la burbuja de Puntos al conectar su wallet; también hay JSON público en `/creator?code=juancripto`.
- Cuenta el 25 % de las comisiones de los usuarios que entran con su enlace durante 12 meses desde que entran. Solo cuenta lo que el contador comprueba (swaps de Solana con memo, operaciones EVM avisadas por la web y Relay).
