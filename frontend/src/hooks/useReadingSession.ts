import { useEffect, useState } from "react";
import { WebSocketService } from "../services/websocket";
import { CameraService } from "../services/camera";

type FaceBox = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export function useReadingSession(sourceCanvas: HTMLCanvasElement | null) {
  const [confusion, setConfusion] = useState<number | null>(null);
  const [status, setStatus] = useState<"connecting" | "connected" | "disconnected" | "error">("connecting");
  const [faceBox, setFaceBox] = useState<FaceBox | null>(null);

  useEffect(() => {
    if (!sourceCanvas) return;

    setConfusion(null);
    setFaceBox(null);
    const websocket = new WebSocketService<{ confusion_prob: number; face_box?: FaceBox | null }>(
      "/api/documents/ws",
    );
    const framePublisher = new CameraService();

    websocket.connect((message) => {
      setConfusion(message.confusion_prob);
      setFaceBox(message.face_box ?? null);
    }, setStatus);

    framePublisher.start(sourceCanvas, (frame) => websocket.send(frame));

    return () => {
      framePublisher.stop();
      websocket.disconnect();
    };
  }, [sourceCanvas]);

  return {
    confusion,
    faceBox,
    status,
  };
}
