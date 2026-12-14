import { useEffect, useState } from "react";
import { WebSocketService } from "../services/websocket";

export interface GazePoint {
  x: number;
  y: number;
}

type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

export function useEyeGaze(sessionId: string) {
  const [gazePoint, setGazePoint] = useState<GazePoint | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  useEffect(() => {
    setGazePoint(null);
    const params = new URLSearchParams({ session_id: sessionId });
    const websocket = new WebSocketService<GazePoint>(
  `/api/documents/ws/eyegaze?${params.toString()}`,
);
    websocket.connect((point) => {
      if (Number.isFinite(point.x) && Number.isFinite(point.y)) setGazePoint(point);
    }, (nextStatus) => {
      setStatus(nextStatus);
      if (nextStatus !== "connected") setGazePoint(null);
    });
    return () => websocket.disconnect();
  }, [sessionId]);

  return { gazePoint, status };
}
