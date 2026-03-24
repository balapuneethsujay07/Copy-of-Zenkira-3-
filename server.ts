import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  // Store current state (in-memory for this demo)
  const globalState = {
    logoVideo: '/video1.mp4', // Default — matches LOGO_DOUBLE_CLICK_VIDEO_URL in constants.tsx
    products: [] // We could sync products too if needed
  };

  wss.on('connection', (ws) => {
    console.log('Client connected');
    
    // Send initial state
    ws.send(JSON.stringify({ type: 'INIT', data: globalState }));

    ws.on('message', (message) => {
      try {
        const payload = JSON.parse(message.toString());
        console.log('Received:', payload.type);

        if (payload.type === 'UPDATE_VIDEO') {
          globalState.logoVideo = payload.data;
          // Broadcast to all clients
          broadcast({ type: 'VIDEO_UPDATED', data: globalState.logoVideo });
        }
        
        if (payload.type === 'UPDATE_PRODUCTS') {
          globalState.products = payload.data;
          broadcast({ type: 'PRODUCTS_UPDATED', data: globalState.products });
        }
      } catch (e) {
        console.error('Error parsing message:', e);
      }
    });
  });

  function broadcast(payload: { type: string; data: unknown }) {
    const message = JSON.stringify(payload);
    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  }

  // API Routes
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' });
  });

  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
