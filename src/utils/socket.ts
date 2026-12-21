import Cookies from 'js-cookie';
import { io } from 'socket.io-client';
import { SERVER_DOMAIN } from 'store/constant';

const initialToken = Cookies.get('accessToken');

export const socket = io(SERVER_DOMAIN, {
  withCredentials: true,
  autoConnect: Boolean(initialToken),
  query: {
    accessToken: initialToken
  }
});

// Har qanday avtomatik qayta ulanishda cookie'dagi eng so'nggi tokenni yuborish
socket.io.on('reconnect_attempt', () => {
  socket.io.opts.query = {
    ...socket.io.opts.query,
    accessToken: Cookies.get('accessToken')
  };
});

/**
 * Token yangilanganda yoki foydalanuvchi kirganda/chiqqanda
 * Socket.IO ulanishini yangi token bilan qayta avtorizatsiya qiladi.
 * @param {string | null | undefined} newToken
 */
export function refreshSocketAuth(newToken?: string | null): void {
  const token = newToken === undefined ? Cookies.get('accessToken') : newToken;

  socket.io.opts.query = {
    ...socket.io.opts.query,
    accessToken: token || undefined
  };

  if (!token) {
    if (socket.connected || socket.active) {
      socket.disconnect();
    }
    return;
  }

  if (socket.connected || socket.active) {
    socket.disconnect();
  }
  socket.connect();
}
