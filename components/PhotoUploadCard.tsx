"use client";

import { useRef, useState } from "react";
import { Upload, X, RefreshCw, Loader2, AlertTriangle, CheckCircle2 } from "lucide-react";
import SilhouetteGuide from "./SilhouetteGuide";
import { validateScanPhoto } from "@/lib/image";

type PhotoUploadCardProps = {
  pose: "front" | "side" | "back";
  label: string;
  required: boolean;
  guidance: string;
  value?: string;
  onChange: (dataUrl: string | null) => void;
};

export default function PhotoUploadCard({ pose, label, required, guidance, value, onChange }: PhotoUploadCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    setValidating(true);
    const result = await validateScanPhoto(file);
    setValidating(false);
    if (!result.ok) {
      setError(result.reason);
      return;
    }
    onChange(result.dataUrl);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    handleFile(event.dataTransfer.files?.[0]);
  }

  return (
    <div className="rounded-xl2 border border-ink/15 bg-white/40 p-4">
      <div className="flex items-center justify-between">
        <p className="font-display text-sm font-semibold text-ink">{label}</p>
        <span className={`font-mono text-xs ${required ? "text-berry" : "text-graphite"}`}>
          {required ? "Required" : "Optional"}
        </span>
      </div>
      <p className="mt-1 text-xs text-graphite">{guidance}</p>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`relative mt-3 flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg border-2 border-dashed transition-colors duration-200 ${
          isDragging ? "border-pine bg-pine/5" : "border-ink/20 bg-chalk"
        }`}
      >
        {value ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={value} alt={`${label} photo preview`} className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-center gap-2 bg-ink/60 p-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="flex items-center gap-1 rounded bg-chalk/90 px-2 py-1 text-xs font-medium text-ink hover:bg-chalk"
              >
                <RefreshCw size={12} aria-hidden="true" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => onChange(null)}
                className="flex items-center gap-1 rounded bg-chalk/90 px-2 py-1 text-xs font-medium text-berry hover:bg-chalk"
              >
                <X size={12} aria-hidden="true" />
                Remove
              </button>
            </div>
            <span className="absolute right-2 top-2 rounded-full bg-pine p-1 text-chalk">
              <CheckCircle2 size={14} aria-hidden="true" />
            </span>
          </>
        ) : validating ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center text-graphite">
            <Loader2 size={22} className="animate-spin" aria-hidden="true" />
            <span className="font-mono text-xs">Checking photo…</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <AlertTriangle size={20} className="text-berry" aria-hidden="true" />
            <span className="text-xs text-berry">{error}</span>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-1 rounded-md border border-ink/20 px-3 py-1.5 text-xs font-medium text-ink hover:bg-ink/5"
            >
              Try another photo
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-4 text-center text-graphite">
            <SilhouetteGuide pose={pose} />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="mt-1 flex items-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-chalk hover:brightness-110"
            >
              <Upload size={13} aria-hidden="true" />
              Upload photo
            </button>
            <span className="font-mono text-[10px] text-graphite">or drag and drop</span>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".jpg,.jpeg,.png,.webp,.heic,.heif,image/*"
          className="sr-only"
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
      </div>
    </div>
  );
}
