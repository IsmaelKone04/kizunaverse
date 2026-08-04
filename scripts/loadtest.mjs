#!/usr/bin/env node
/**
 * Charge un salon KizunaVerse avec N joueurs simulés.
 *
 * MAX_PLAYERS vaut 12 et n'avait jamais été éprouvé : ni le serveur, ni
 * l'encodage des trames, ni les diffusions n'avaient été mesurés sous charge.
 * Réunir douze téléphones étant peu pratique, ce script joue leur rôle.
 *
 *   node scripts/loadtest.mjs 192.168.43.1 8080 --players 12
 *
 * L'hôte doit être dans le salon (phase lobby). Le script se connecte, se
 * déclare prêt, répond à chaque question au bout d'un délai aléatoire, et
 * rapporte les latences observées.
 *
 * Aucune dépendance : WebSocket est natif à partir de Node 22.
 */

const [, , ipArg, portArg, ...rest] = process.argv;

if (!ipArg) {
  console.error('Usage : node scripts/loadtest.mjs <ip> [port] [--players N] [--spectators N]');
  process.exit(1);
}

const ip = ipArg;
const port = Number(portArg) || 8080;
const flag = (name, fallback) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 && rest[i + 1] ? Number(rest[i + 1]) : fallback;
};
const players = flag('players', 12);
const spectators = flag('spectators', 0);

const PROTOCOL_VERSION = 1;
const AVATARS = ['fox', 'cat', 'panda', 'owl', 'wolf', 'bear'];

let midCounter = 0;
const encode = (payload) =>
  JSON.stringify({ v: PROTOCOL_VERSION, mid: `lt${++midCounter}`, ts: Date.now(), payload });

const stats = {
  connected: 0,
  refused: 0,
  questions: 0,
  answers: 0,
  latencies: [],
  errors: new Map(),
};

function note(err) {
  stats.errors.set(err, (stats.errors.get(err) ?? 0) + 1);
}

function spawnBot(index, asSpectator) {
  const name = asSpectator ? `Spec${index}` : `Bot${index}`;
  const ws = new WebSocket(`ws://${ip}:${port}`);
  let joinedAt = 0;
  let answeredId = null;

  ws.addEventListener('open', () => {
    joinedAt = Date.now();
    ws.send(
      encode({
        type: 'join',
        name,
        avatar: AVATARS[index % AVATARS.length],
        version: PROTOCOL_VERSION,
        asSpectator,
      }),
    );
  });

  ws.addEventListener('message', (event) => {
    let env;
    try {
      env = JSON.parse(String(event.data));
    } catch {
      return note('trame illisible');
    }
    const msg = env?.payload;
    if (!msg || typeof msg.type !== 'string') return;

    switch (msg.type) {
      case 'welcome':
        stats.connected++;
        stats.latencies.push(Date.now() - joinedAt);
        if (!asSpectator) ws.send(encode({ type: 'ready', ready: true }));
        break;

      case 'question': {
        if (asSpectator || msg.question.id === answeredId) break;
        answeredId = msg.question.id;
        stats.questions++;
        // Spread the answers across the window: a burst at t=0 would test
        // something the game never actually does.
        const delay = Math.random() * Math.min(msg.durationMs * 0.8, 8000);
        setTimeout(() => {
          if (ws.readyState !== 1) return;
          stats.answers++;
          ws.send(
            encode({
              type: 'answer',
              questionId: msg.question.id,
              optionIndex: Math.floor(Math.random() * msg.question.options.length),
            }),
          );
        }, delay);
        break;
      }

      case 'ping':
        ws.send(encode({ type: 'pong', ts: msg.ts }));
        break;

      case 'kick':
        note(`expulsé : ${msg.reason}`);
        break;

      case 'error':
        stats.refused++;
        note(`${msg.code} — ${msg.message}`);
        break;

      default:
        break;
    }
  });

  ws.addEventListener('error', () => note('erreur de socket'));
  ws.addEventListener('close', () => {
    stats.connected = Math.max(0, stats.connected - 1);
  });

  return ws;
}

const sockets = [];
// Staggered, like real people scanning a QR code one after the other.
for (let i = 0; i < players + spectators; i++) {
  setTimeout(() => sockets.push(spawnBot(i + 1, i >= players)), i * 250);
}

function percentile(values, p) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

const report = setInterval(() => {
  console.log(
    `connectés ${stats.connected}/${players + spectators} · questions ${stats.questions} · ` +
      `réponses ${stats.answers} · handshake p50 ${percentile(stats.latencies, 50)}ms ` +
      `p95 ${percentile(stats.latencies, 95)}ms`,
  );
  for (const [err, n] of stats.errors) console.log(`  ⚠ ${err} (×${n})`);
  stats.errors.clear();
}, 5000);

const stop = () => {
  clearInterval(report);
  for (const ws of sockets) {
    try {
      ws.close();
    } catch {
      // socket already gone
    }
  }
  console.log(
    `\nFin. Handshake p50 ${percentile(stats.latencies, 50)}ms · ` +
      `p95 ${percentile(stats.latencies, 95)}ms · max ${Math.max(0, ...stats.latencies)}ms · ` +
      `${stats.refused} refus.`,
  );
  process.exit(0);
};

process.on('SIGINT', stop);
console.log(
  `Connexion de ${players} joueur(s) et ${spectators} spectateur(s) à ${ip}:${port}. Ctrl+C pour arrêter.`,
);
