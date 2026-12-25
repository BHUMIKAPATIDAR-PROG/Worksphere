import { io } from 'socket.io-client';
import { getToken } from './api';
let socket = null;
export function connectSocket() {
  if (socket) return socket;
  socket = io(import.meta.env.VITE_API_URL || undefined, { auth: (cb) => cb({ token: getToken() }), transports: ['websocket', 'polling'] });
  return socket;
}
export function disconnectSocket() { if (socket) { socket.disconnect(); socket = null; } }
