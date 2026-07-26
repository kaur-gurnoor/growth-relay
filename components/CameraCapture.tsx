"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, RotateCcw, AlertTriangle, Upload, X, RefreshCw, Loader2, Check, ZoomIn } from "lucide-react";
import Button from "./ui/Button";

type CameraState =
  | "initializing"
  | "live"
  | "captured"
  | "confirming"
  | "denied"
  | "unavailable"
  | "in-use"
  | "unsupported";

type FacingMode = "user" | "environment";

type CameraCaptureProps = {
  onConfirm: (dataUrl: string) => void;
  onCancel: () => void;
  instructions: string;
};

const ERROR_MESSAGES: Record<Exclude<CameraState, "initializing" | "live" | "captured" | "confirming">, string> = {
  denied:
    "Camera access was blocked. Look for a camera icon in your browser's address bar, allow access, then try again.",
  unavailable: "No usable camera was found on this device. You can upload a photo instead.",
  "in-use": "Another app or browser tab seems to be using the camera right now. Close it and try again.",
  unsupported: "This browser doesn't support in-browser camera capture. Try Chrome, Firefox, Safari, or Edge, or upload a photo instead.",
};

export default function CameraCapture({ onConfirm, onCancel, instructions }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [state, setState] = useState<CameraState>("initializing");
  const [facingMode, setFacingMode] = useState<FacingMode>("environment");
  const [multipleCameras, setMultipleCameras] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [zoomed, setZoomed] = useState(false);

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const startCamera = useCallback(async (mode: FacingMode) => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setState("unsupported");
      return;
    }
    setState("initializing");
    stopStream();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: mode }, width: { ideal: 960 }, height: { ideal: 1280 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setState("live");

      if (navigator.mediaDevices.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        setMultipleCameras(devices.filter((device) => device.kind === "videoinput").length > 1);
      }
    } catch (error) {
      if (error instanceof DOMException) {
        if (error.name === "NotAllowedError" || error.name === "PermissionDeniedError") {
          setState("denied");
        } else if (error.name === "NotFoundError" || error.name === "DevicesNotFoundError") {
          setState("unavailable");
        } else if (error.name === "NotReadableError" || error.name === "TrackStartError") {
          setState("in-use");
        } else if (error.name === "OverconstrainedError") {
          startCamera(mode === "environment" ? "user" : "environment");
          return;
        } else {
          setState("unavailable");
        }
      } else {
        setState("unavailable");
      }
    }
  }, [stopStream]);

  useEffect(() => {
    startCamera(facingMode);
    return () => stopStream();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function switchCamera() {
    const next: FacingMode = facingMode === "environment" ? "user" : "environment";
    setFacingMode(next);
    startCamera(next);
  }

  function capture() {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) return;
    if (facingMode === "user") {
      context.translate(canvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setCapturedPreview(dataUrl);
    stopStream();
    setState("captured");
  }

  function retake() {
    setCapturedPreview(null);
    setZoomed(false);
    startCamera(facingMode);
  }

  function confirm() {
    if (!capturedPreview || state === "confirming") return;
    setState("confirming");
    onConfirm(capturedPreview);
  }

  function close() {
    stopStream();
    onCancel();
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

  const isErrorState = state === "denied" || state === "unavailable" || state === "in-use" || state === "unsupported";

  return (
    <div className="rounded-xl2 border border-ink/15 bg-white/40 p-6">
      <p className="text-graphite">{instructions}</p>

      <div className="relative mt-5 flex justify-center">
        <div className="relative flex aspect-[3/4] w-full max-w-xs items-center justify-center overflow-hidden rounded-lg border-2 border-ink/15 bg-ink">
          <video
            ref={videoRef}
            playsInline
            muted
            aria-label="Live camera preview"
            className={`h-full w-full object-cover ${state === "live" ? "block" : "hidden"} ${
              facingMode === "user" ? "-scale-x-100" : ""
            }`}
          />

          {state === "live" && (
            <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-dashed border-chalk/60" aria-hidden="true" />
          )}

          {state === "captured" && capturedPreview && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={capturedPreview}
              alt="Captured photo preview"
              onClick={() => setZoomed((value) => !value)}
              className={`h-full w-full cursor-zoom-in object-cover transition-transform duration-300 ${zoomed ? "scale-150 cursor-zoom-out" : ""}`}
            />
          )}

          {state === "initializing" && (
            <div className="flex flex-col items-center gap-2 px-5 text-center text-chalk">
              <Loader2 size={22} className="animate-spin" aria-hidden="true" />
              <span className="font-mono text-xs">Starting the camera…</span>
            </div>
          )}

          {isErrorState && (
            <div className="flex flex-col items-center gap-2 px-5 text-center text-chalk">
              <AlertTriangle size={22} aria-hidden="true" />
              <span className="text-xs">{state === "denied" ? "Camera blocked" : state === "in-use" ? "Camera busy" : "Camera unavailable"}</span>
            </div>
          )}

          {state === "live" && (
            <button
              onClick={close}
              aria-label="Close camera"
              className="absolute right-2 top-2 rounded-full bg-ink/60 p-2 text-chalk hover:bg-ink/80"
            >
              <X size={16} />
            </button>
          )}

          {state === "live" && multipleCameras && (
            <button
              onClick={switchCamera}
              aria-label="Switch camera"
              className="absolute left-2 top-2 rounded-full bg-ink/60 p-2 text-chalk hover:bg-ink/80"
            >
              <RefreshCw size={16} />
            </button>
          )}

          {state === "captured" && (
            <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-ink/60 px-2 py-1 text-xs text-chalk">
              <ZoomIn size={12} aria-hidden="true" />
              Tap to zoom
            </span>
          )}
        </div>
      </div>

      {state === "live" && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={capture}>
            <Camera size={16} aria-hidden="true" />
            Capture photo
          </Button>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
        </div>
      )}

      {(state === "captured" || state === "confirming") && (
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={confirm} disabled={state === "confirming"}>
            <Check size={16} aria-hidden="true" />
            {state === "confirming" ? "Using photo…" : "Use photo"}
          </Button>
          <Button variant="secondary" onClick={retake} disabled={state === "confirming"}>
            <RotateCcw size={16} aria-hidden="true" />
            Retake
          </Button>
          <Button variant="ghost" onClick={close} disabled={state === "confirming"}>
            Cancel
          </Button>
        </div>
      )}

      {isErrorState && (
        <div className="mt-5 space-y-3">
          <p className="text-sm text-graphite">{ERROR_MESSAGES[state]}</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => startCamera(facingMode)}>
              Try camera again
            </Button>
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5">
              <Upload size={16} aria-hidden="true" />
              Upload a photo instead
              <input type="file" accept="image/*" className="sr-only" onChange={handleFileFallback} />
            </label>
            <Button variant="ghost" onClick={close}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
