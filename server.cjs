const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;

// Ensure records directory exists
const recordsDir = path.join(__dirname, 'records');
if (!fs.existsSync(recordsDir)) {
  fs.mkdirSync(recordsDir);
}

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/records', express.static(recordsDir)); // Serve audio files

// In-memory alert store (for the simple dashboard)
const alerts = [];

// ── Dashboard UI ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  const alertCards = alerts.length > 0 
    ? alerts.map(a => `
        <div class="card">
          <div class="header">
            <span class="timestamp">${new Date(a.timestamp).toLocaleString()}</span>
            <span class="status">RECEIVED</span>
          </div>
          <p><strong>GPS:</strong> ${a.coords ? `${a.coords.lat}, ${a.coords.lon}` : 'UNKNOWN'}</p>
          <p><strong>Device:</strong> ${a.userAgent}</p>
          ${a.audioUrl ? `<br><audio controls src="${a.audioUrl}"></audio>` : ''}
        </div>
      `).reverse().join('')
    : '<p style="color: #64748b; text-align: center; padding: 2rem;">No alerts received yet. Trigger one in the app!</p>';

  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Silent Alert Dashboard</title>
      <style>
        body { font-family: -apple-system, system-ui, sans-serif; background: #0b1120; color: #f8fafc; padding: 2rem; }
        .container { max-width: 600px; margin: 0 auto; }
        h1 { font-size: 1.5rem; text-align: center; color: #38bdf8; margin-bottom: 2rem; }
        .card { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); border-radius: 12px; padding: 1.5rem; margin-bottom: 1rem; }
        .header { display: flex; justify-content: space-between; margin-bottom: 1rem; }
        .timestamp { font-size: 0.8rem; color: #94a3b8; }
        .status { font-size: 0.65rem; font-weight: 800; background: #0ea5e9; color: white; padding: 2px 8px; border-radius: 999px; }
        p { margin: 0.5rem 0; font-size: 0.9rem; }
        audio { width: 100%; margin-top: 0.5rem; filter: invert(0.8); }
        .refresh { text-align: center; margin-top: 2rem; font-size: 0.75rem; color: #475569; }
      </style>
      <meta http-equiv="refresh" content="5">
    </head>
    <body>
      <div class="container">
        <h1>🚨 Silent Alert Admin</h1>
        ${alertCards}
        <div class="refresh">Auto-refreshing every 5s...</div>
      </div>
    </body>
    </html>
  `);
});

// ── Alert Endpoint ───────────────────────────────────────────────────────────
app.post('/api/silent-alert', (req, res) => {
  const { timestamp, coords, audioBlob_base64, userAgent } = req.body;

  console.log('\n🚨 SILENT ALERT RECEIVED');
  console.log('──────────────────────────────────────────────────');
  console.log(`Timestamp: ${timestamp}`);
  console.log(`Location:  ${coords ? `Lat: ${coords.lat}, Lon: ${coords.lon}` : 'UNKNOWN'}`);
  console.log(`Device:    ${userAgent}`);
  console.log('──────────────────────────────────────────────────');

  // Save audio if present
  let audioUrl = null;
  if (audioBlob_base64) {
    const fileName = `alert_${Date.now()}.webm`;
    const filePath = path.join(recordsDir, fileName);
    const audioBuffer = Buffer.from(audioBlob_base64, 'base64');

    fs.writeFile(filePath, audioBuffer, (err) => {
      if (err) {
        console.error('❌ Error saving audio:', err.message);
      } else {
        console.log(`✅ Audio saved: records/${fileName}`);
      }
    });
    audioUrl = `/records/${fileName}`;
  }

  // Store alert for dashboard
  alerts.push({ timestamp, coords, userAgent, audioUrl });

  // Respond to the client
  res.status(200).json({ status: 'success', message: 'Alert processed' });
});

// Start Server
app.listen(PORT, () => {
  console.log(`🚀 Mock Backend running on http://localhost:${PORT}`);
  console.log(`📡 Listening for silent alerts on /api/silent-alert...`);
  console.log(`📁 Audio recordings will be saved in /records/`);
});
