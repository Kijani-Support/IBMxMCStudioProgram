import express from 'express';
import http from 'node:http';
import path from 'node:path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { createAiAdvisorRouter } from './server/aiAdvisorRoutes';
import { createDossierRouter } from './server/dossierRoutes';

dotenv.config();

const PORT = 3000;

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '4mb' }));

  app.use(createDossierRouter());
  app.use(createAiAdvisorRouter());

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*all', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      plugins: hmrDisabled
        ? [
            {
              name: 'disable-vite-client-hmr-socket',
              transform(code: string, id: string) {
                const cleanId = id.split('?')[0].replace(/\\/g, '/');
                if (cleanId.endsWith('/vite/dist/client/client.mjs')) {
                  return code.replace(
                    /let wsTransport = createWebSocketModuleRunnerTransport\([\s\S]*?\}\);/,
                    'let wsTransport = { connect: async () => {}, disconnect: async () => {}, send: () => {} };',
                  );
                }
                return undefined;
              },
            },
          ]
        : [],
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Cross-Border Launch Navigator running on http://localhost:${PORT}`);
  });
}

startServer();
