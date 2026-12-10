const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');

const app = express();
app.use(cors());

// Endpoint untuk pengecekan UptimeRobot agar server tidak tidur (sleep)
app.get('/', (req, res) => {
  res.status(200).send('QSO.MY.ID Relay Server Active');
});

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', clients: wss ? wss.clients.size : 0 });
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Heartbeat untuk menjaga koneksi tetap hidup dan mencegah putus-nyambung
function heartbeat() {
  this.isAlive = true;
}

wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', heartbeat);

  ws.on('message', (data, isBinary) => {
    // Meneruskan sinyal PTT, WebRTC, atau paket audio ke semua user lain yang terhubung
    wss.clients.forEach((client) => {
      if (client !== ws && client.readyState === WebSocket.OPEN) {
        client.send(data, { binary: isBinary });
      }
    });
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err.message);
  });
});

// Cek koneksi setiap 25 detik dan bersihkan sesi yang menggantung
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) return ws.terminate();
    ws.isAlive = false;
    ws.ping();
  });
}, 25000);

wss.on('close', () => {
  clearInterval(interval);
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server berjalan di port ${PORT}`);
});