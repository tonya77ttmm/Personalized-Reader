import { useEffect, useRef, useState } from "react";
import { useReadingSession } from "../hooks/useReadingSession";
import { useCamera } from "../hooks/useCamera";
import { useEyeGaze, type GazePoint } from "../hooks/useEyeGaze";


function GazeOverlay({ point, enabled }: { point: GazePoint | null; enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d");
    if (!context || !point) return;

    const draw = ({ x, y }: GazePoint) => {
      context.beginPath();
      context.arc(x, y, 3, 0, Math.PI * 2);
      context.fillStyle = "#ec4899";
      context.fill();
    };

    draw(point);
  }, [point]);

  return <canvas ref={canvasRef} width={2560} height={1440} aria-hidden="true" style={{ position: "fixed", top: 0, left: 0, width: "2560px", height: "1440px", visibility: enabled ? "visible" : "hidden", pointerEvents: "none", zIndex: 3000 }} />;
}

type ConfusionPanelProps = {
  sessionId: string;
};

export function ConfusionPanel({ sessionId }: ConfusionPanelProps) {
  const [showGaze, setShowGaze] = useState(true);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const { sourceCanvas, error: cameraError, isReady } = useCamera();
  const { confusion, faceBox, status: confusionStatus } = useReadingSession(sourceCanvas);
  const { gazePoint, status: gazeStatus } = useEyeGaze(sessionId);
  const frameSize = {
    width: sourceCanvas?.width || 640,
    height: sourceCanvas?.height || 480,
  };

  useEffect(() => {
    if (!sourceCanvas || !previewCanvasRef.current) return;
    const preview = previewCanvasRef.current;
    const context = preview.getContext("2d");
    let frameId = 0;
    const drawPreview = () => {
      if (preview.width !== sourceCanvas.width || preview.height !== sourceCanvas.height) {
        preview.width = sourceCanvas.width;
        preview.height = sourceCanvas.height;
      }
      context?.drawImage(sourceCanvas, 0, 0);
      frameId = requestAnimationFrame(drawPreview);
    };
    drawPreview();
    return () => cancelAnimationFrame(frameId);
  }, [sourceCanvas]);

  return (
    <>
    <GazeOverlay point={gazeStatus === "connected" ? gazePoint : null} enabled={showGaze} />
    <div style={{ position: "fixed", top: 0, left: 0, width: "320px", padding: "5px", background: "white", borderRadius: "10px", boxShadow: "0 0 10px gray", zIndex: 1000 }}>
      <div style={{ position: "relative", transform: "scaleX(-1)" }}>
        <canvas ref={previewCanvasRef} style={{ width: "100%", display: "block" }} />
        {faceBox && confusionStatus === "connected" && (
          <div style={{ position: "absolute", left: `${(faceBox.x / frameSize.width) * 100}%`, top: `${(faceBox.y / frameSize.height) * 100}%`, width: `${(faceBox.width / frameSize.width) * 100}%`, height: `${(faceBox.height / frameSize.height) * 100}%`, border: "2px solid red" }} />
        )}
      </div>
      <p style={{ fontSize: "12px", marginTop: "5px" }}>
        {cameraError ?? (!isReady ? "Starting camera?" : confusionStatus !== "connected" ? `Confusion: ${confusionStatus}` : confusion === null ? "Waiting for prediction?" : confusion > 0.3 ? "Confused" : "Not confused")}
      </p>
      <button type="button" onClick={() => setShowGaze((visible) => !visible)} aria-pressed={showGaze} style={{ fontSize: "12px" }}>
        {showGaze ? "Hide gaze dots" : "Show gaze dots"}
      </button>
      <p style={{ fontSize: "12px" }}>
        Eye tracker: {gazeStatus}
        {gazePoint && ` ? Gaze: ${Math.round(gazePoint.x)}, ${Math.round(gazePoint.y)}`}
      </p>
    </div>
    </>
  );
}
