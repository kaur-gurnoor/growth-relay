"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, AlertTriangle, Upload } from "lucide-react";
import Button from "./ui/Button";

type CameraState = "idle" | "requesting" | "live" | "captured" | "denied" | "unavailable";

type CameraCaptureProps = {
  onCapture: (dataUrl: string) => void;
  instructions: string;
};

export default function CameraCapture({ onCapture, instructions }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>("idle");
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopStream, [stopStream]);

  async function startCamera() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("unavailable");
      return;
    }
    setState("requesting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState("live");
    } catch (error) {
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        setState("denied");
      } else {
        setState("unavailable");
      }
    }
  }

  function capture() {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setCapturedPreview(dataUrl);
    stopStream();
    setState("captured");
  }

  function retake() {
    setCapturedPreview(null);
    startCamera();
  }

  function confirm() {
    if (capturedPreview) onCapture(capturedPreview);
  }

  function handleFileFallback(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCapturedPreview(dataUrl);
      setState("captured");
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="rounded-xl2 border border-ink/15 bg-white/40 p-6">
      <p className="text-graphite">{instructions}</p>

      <div className="mt-5 flex justify-center">
        <div className="relative flex aspect-[3/4] w-full max-w-xs items-center justify-center overflow-hidden rounded-lg border-2 border-ink/15 bg-ink">
          {state === "live" && (
            <video ref={videoRef} className="h-full w-full object-cover" playsInline muted aria-label="Live camera preview" />
          )}
          {state === "captured" && capturedPreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={capturedPreview} alt="Captured photo preview" className="h-full w-full object-cover" />
          )}
          {(state === "idle" || state === "requesting") && (
            <span className="px-4 text-center font-mono text-xs text-chalk/70">
              {state === "requesting" ? "Requesting camera access…" : "Camera preview will appear here"}
            </span>
          )}
          {state === "denied" && (
            <div className="flex flex-col items-center gap-2 px-5 text-center text-chalk">
              <AlertTriangle size={22} aria-hidden="true" />
              <span className="text-xs">Camera access was blocked</span>
            </div>
          )}
          {state === "unavailable" && (
            <div className="flex flex-col items-center gap-2 px-5 text-center text-chalk">
              <AlertTriangle size={22} aria-hidden="true" />
              <span className="text-xs">No camera found on this device</span>
            </div>
          )}
        </div>
      </div>

      {(state === "idle" || state === "requesting") && (
        <Button onClick={startCamera} disabled={state === "requesting"} className="mt-5 w-full sm:w-auto">
          <Camera size={16} aria-hidden="true" />
          Turn on camera
        </Button>
      )}

      {state === "live" && (
        <Button onClick={capture} className="mt-5 w-full sm:w-auto">
          <Camera size={16} aria-hidden="true" />
          Capture
        </Button>
      )}

      {state === "captured" && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={confirm}>Use this photo</Button>
          <Button variant="secondary" onClick={retake}>
            <RotateCcw size={16} aria-hidden="true" />
            Retake
          </Button>
        </div>
      )}

      {(state === "denied" || state === "unavailable") && (
        <div className="mt-5 space-y-3">
          <p className="text-sm text-graphite">
            {state === "denied"
              ? "Growth Relay needs camera permission to take this photo. Check your browser's site settings (usually the camera icon in the address bar) and allow camera access, then try again. Safari, Chrome, and Firefox all support this on both desktop and mobile."
              : "This device doesn't seem to have a usable camera, or your browser doesn't support in-browser capture. You can upload a photo instead."}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={startCamera}>
              Try camera again
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5">
              <Upload size={16} aria-hidden="true" />
              Upload a photo instead
              <input type="file" accept="image/*" className="sr-only" onChange={handleFileFallback} />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
