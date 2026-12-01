export class WebSocketService<TMessage> {
  private socket: WebSocket | null = null;

  constructor(private readonly url: string) {}

  connect(
    onMessage: (data: TMessage) => void,
    onStatus?: (status: "connecting" | "connected" | "disconnected" | "error") => void,
  ) {
    this.disconnect();
    onStatus?.("connecting");
    const socket = new WebSocket(this.url);
    this.socket = socket;
    socket.onopen = () => onStatus?.("connected");
    socket.onmessage = (event) => {
      let data: TMessage;
      try {
        data = JSON.parse(event.data) as TMessage;
      } catch {
        onStatus?.("error");
        return;
      }
      onMessage(data);
    };
    socket.onerror = () => onStatus?.("error");
    socket.onclose = () => {
      if (this.socket === socket) this.socket = null;
      onStatus?.("disconnected");
    };
  }

  send(data: Blob | ArrayBuffer | string) {
    if (this.socket?.readyState !== WebSocket.OPEN) return false;
    this.socket.send(data);
    return true;
  }

  disconnect() {
    const socket = this.socket;
    this.socket = null;
    if (!socket) return;
    socket.onopen = null;
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    socket.close();
  }
}
