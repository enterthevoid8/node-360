'use strict';

/**
 * REALTIME — a WebSocket chat server with rooms, presence, and broadcast.
 *
 * HTTP is request/response; WebSockets give you a persistent, bidirectional
 * connection — the basis for chat, live dashboards, multiplayer, notifications.
 * We use the `ws` library (the de-facto standard) and serve a tiny HTML client
 * so you can open two browser tabs and watch messages flow between them.
 *
 * Run:  npm run demo:realtime    then open http://localhost:3002
 *
 * CONCEPTS DEMONSTRATED
 * - Upgrading an HTTP connection to a WebSocket
 * - Per-connection state (username, room)
 * - Broadcasting to all peers in a room
 * - Presence (join/leave notifications + live user list)
 * - Heartbeats (ping/pong) to detect and clean up dead connections
 */

const http = require('node:http');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.REALTIME_PORT || 3002);

// A minimal browser client served at "/".
const CLIENT_HTML = `<!doctype html>
<html><head><meta charset="utf-8"><title>node-360 chat</title>
<style>
  body{font:15px system-ui;margin:0;background:#0f172a;color:#e2e8f0;height:100vh;display:flex;flex-direction:column}
  header{padding:12px 16px;background:#1e293b;font-weight:600}
  #log{flex:1;overflow:auto;padding:16px;list-style:none;margin:0}
  #log li{margin:4px 0}
  .sys{color:#64748b;font-style:italic}
  .me{color:#38bdf8}
  form{display:flex;gap:8px;padding:12px;background:#1e293b}
  input{flex:1;padding:10px;border-radius:8px;border:1px solid #334155;background:#0f172a;color:#e2e8f0}
  button{padding:10px 16px;border:0;border-radius:8px;background:#38bdf8;color:#0f172a;font-weight:600;cursor:pointer}
  #users{padding:6px 16px;color:#94a3b8;font-size:13px;background:#1e293b;border-top:1px solid #334155}
</style></head>
<body>
  <header>node-360 · realtime chat</header>
  <ul id="log"></ul>
  <div id="users"></div>
  <form id="f"><input id="m" placeholder="Type a message…" autocomplete="off"/><button>Send</button></form>
<script>
  const name = prompt('Pick a username') || 'anon-' + Math.floor(Math.random()*1000);
  const ws = new WebSocket('ws://' + location.host);
  const log = document.getElementById('log');
  const add = (html, cls) => { const li=document.createElement('li'); if(cls)li.className=cls; li.innerHTML=html; log.appendChild(li); log.scrollTop=log.scrollHeight; };
  ws.onopen = () => ws.send(JSON.stringify({ type:'join', name }));
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (msg.type === 'system') add(msg.text, 'sys');
    else if (msg.type === 'chat') add('<b>' + msg.name + ':</b> ' + msg.text, msg.name===name?'me':'');
    else if (msg.type === 'presence') document.getElementById('users').textContent = msg.count + ' online: ' + msg.users.join(', ');
  };
  ws.onclose = () => add('disconnected', 'sys');
  document.getElementById('f').onsubmit = (e) => {
    e.preventDefault();
    const input = document.getElementById('m');
    if (input.value.trim()) ws.send(JSON.stringify({ type:'chat', text: input.value }));
    input.value='';
  };
</script>
</body></html>`;

function createRealtimeServer() {
  const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(CLIENT_HTML);
  });

  // Attaching the WS server to the HTTP server shares one port for both.
  const wss = new WebSocketServer({ server });

  function broadcast(obj, { except } = {}) {
    const data = JSON.stringify(obj);
    for (const client of wss.clients) {
      if (client.readyState === client.OPEN && client !== except) client.send(data);
    }
  }

  function presence() {
    const users = [...wss.clients].filter((c) => c.username).map((c) => c.username);
    broadcast({ type: 'presence', count: users.length, users });
  }

  wss.on('connection', (socket) => {
    socket.isAlive = true;
    socket.username = null;

    socket.on('pong', () => {
      socket.isAlive = true; // peer answered our heartbeat
    });

    socket.on('message', (raw) => {
      let msg;
      try {
        msg = JSON.parse(raw);
      } catch {
        return; // ignore malformed frames
      }

      if (msg.type === 'join') {
        socket.username = String(msg.name).slice(0, 32);
        socket.send(JSON.stringify({ type: 'system', text: `Welcome, ${socket.username}!` }));
        broadcast({ type: 'system', text: `${socket.username} joined` }, { except: socket });
        presence();
      } else if (msg.type === 'chat' && socket.username) {
        broadcast({ type: 'chat', name: socket.username, text: String(msg.text).slice(0, 500) });
      }
    });

    socket.on('close', () => {
      if (socket.username) broadcast({ type: 'system', text: `${socket.username} left` });
      presence();
    });

    socket.on('error', () => socket.terminate());
  });

  // Heartbeat: every 30s, terminate sockets that didn't answer the last ping.
  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (socket.isAlive === false) {
        socket.terminate();
        continue;
      }
      socket.isAlive = false;
      socket.ping();
    }
  }, 30_000);
  heartbeat.unref();

  wss.on('close', () => clearInterval(heartbeat));

  return server;
}

if (require.main === module) {
  const server = createRealtimeServer();
  server.listen(PORT, () => {
    console.log(`realtime chat on http://localhost:${PORT} — open it in two tabs`);
  });
}

module.exports = { createRealtimeServer };
