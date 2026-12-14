import { useEffect, useState } from "react";

/** Owns the camera stream and exposes unmirrored frames for confusion prediction. */
export function useCamera() {
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | null = null;
    let frameId = 0;
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;

    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: "user" },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Unable to create camera canvas.");
        const draw = () => {
          if (cancelled) return;
          if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0);
          }
          frameId = requestAnimationFrame(draw);
        };
        draw();
        setSourceCanvas(canvas);
      } catch (cause) {
        stream?.getTracks().forEach((track) => track.stop());
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Unable to start camera.");
      }
    };
    void start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      video.pause();
      video.srcObject = null;
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return { sourceCanvas, error, isReady: sourceCanvas !== null };
}
