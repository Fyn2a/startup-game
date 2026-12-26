// Vercel runs this as a native ES module, which needs the file extension in the import.
import { chatOptionsFromEnv, createChatProxy } from '../server/chatCore.js';

/** POST /api/chat. Kept between requests, so that a warm function remembers which models are resting. */
export default createChatProxy(chatOptionsFromEnv(process.env)).handleChat;
