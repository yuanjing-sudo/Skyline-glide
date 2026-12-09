import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function extractErrorStatusAndMessage(err: unknown): {
  status: number;
  message: string;
} {
  if (err && typeof err === 'object') {
    const record = err as Record<string, unknown>;
    const rawStatus =
      typeof record.status === 'number'
        ? record.status
        : typeof record.code === 'number'
          ? record.code
          : 500;
    const status = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 500;
    const message =
      typeof record.message === 'string' && record.message.trim().length > 0
        ? record.message
        : 'Failed to create Genie 4 live world session.';
    return {status, message};
  }
  return {
    status: 500,
    message: 'Failed to create Genie 4 live world session.',
  };
}

async function startServer() {
  const app = express();
  // Cloud Run terminates TLS at its proxy; trust one proxy hop for client IP rate limits.
  app.set('trust proxy', 1);

  // GitHub Pages is a separate origin from Cloud Run. Handle browser CORS
  // preflight explicitly; without this, OPTIONS can be rejected before the
  // actual POST reaches /api/genie/session (often surfaced as HTTP 405).
  const allowedOrigins = new Set([
    'https://yuanjing-sudo.github.io',
    ...(process.env.CORS_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
  ]);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Max-Age', '600');
    }
    if (req.method === 'OPTIONS') {
      if (origin && !allowedOrigins.has(origin)) {
        res.status(403).json({error: 'This website origin is not allowed to use the Live World API.'});
        return;
      }
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({limit: '1mb'}));

  // Basic per-instance protection for the public, billable session-creation endpoint.
  // Cloud Run can run multiple instances, so this is a guardrail rather than a full quota system.
  const sessionRequests = new Map<string, {count: number; resetAt: number}>();
  const SESSION_WINDOW_MS = 10 * 60 * 1000;
  const SESSION_LIMIT = 4;

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/genie/session', (_req, res) => {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({error: 'Use POST to create a Live World session. The API is available at this route.'});
  });

  app.post('/api/genie/session', async (req, res) => {
    const now = Date.now();
    const clientIp = req.ip || 'unknown';
    const bucket = sessionRequests.get(clientIp);
    if (!bucket || now >= bucket.resetAt) {
      sessionRequests.set(clientIp, {count: 1, resetAt: now + SESSION_WINDOW_MS});
    } else if (bucket.count >= SESSION_LIMIT) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      res.status(429).json({error: 'Too many Live World launch attempts. Please wait a few minutes and try again.'});
      return;
    } else {
      bucket.count += 1;
    }

    // Periodically remove expired buckets so the map stays bounded over time.
    if (sessionRequests.size > 1000) {
      for (const [ip, entry] of sessionRequests) {
        if (now >= entry.resetAt) sessionRequests.delete(ip);
      }
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(403).json({
        error:
          'A paid GEMINI_API_KEY is required in Settings -> Secrets to launch Genie 4 Live World.',
      });
      return;
    }

    try {
      const serverAi = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {'User-Agent': 'aistudio-build'},
        },
      });

      const interaction = await serverAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      });

      const tokenResp = await serverAi.interactions.authTokens.create(
        interaction.id,
        {api_version: 'v1beta'},
      );

      res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err) {
      const {status, message} = extractErrorStatusAndMessage(err);
      res.status(status).json({error: message});
    }
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexPath = path.join(distDir, 'index.html');
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Skyline Skate server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
