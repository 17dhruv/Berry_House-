import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3000';

type SocketEventCallback = (...args: unknown[]) => void;

class SocketClient {
  private socket: Socket | null = null;
  private tenantId: string | null = null;

  connect(token: string, tenantId: string) {
    if (this.socket?.connected) return;

    this.socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    this.tenantId = tenantId;

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket?.id);
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.tenantId = null;
    }
  }

  subscribe(channels: string[]) {
    if (this.socket && this.tenantId) {
      this.socket.emit('subscribe', { channels, tenantId: this.tenantId });
    }
  }

  on(event: string, callback: SocketEventCallback) {
    this.socket?.on(event, callback);
  }

  off(event: string, callback?: SocketEventCallback) {
    if (callback) {
      this.socket?.off(event, callback);
    } else {
      this.socket?.off(event);
    }
  }

  emit(event: string, data: unknown) {
    this.socket?.emit(event, data);
  }

  get isConnected(): boolean {
    return this.socket?.connected ?? false;
  }
}

export const socketClient = new SocketClient();
