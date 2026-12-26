import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { createChatProxy, type ChatProxyOptions } from './chatCore';

/** Serves the endpoints from api/ in `vite` and `vite preview` too, with the same code behind them. */
export function chatProxyPlugin(options: ChatProxyOptions = {}): Plugin {
  const { handleStatus, handleChat } = createChatProxy(options);

  const middleware = (req: IncomingMessage, res: ServerResponse, next: () => void): void => {
    const path = req.url?.split('?')[0];
    if (path === '/api/chat/status') handleStatus(req, res);
    else if (path === '/api/chat') void handleChat(req, res);
    else next();
  };

  return {
    name: 'chat-proxy',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}
