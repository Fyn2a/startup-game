import { chatOptionsFromEnv, createChatProxy } from '../../server/chatCore.js';

/** GET /api/chat/status */
export default createChatProxy(chatOptionsFromEnv(process.env)).handleStatus;
