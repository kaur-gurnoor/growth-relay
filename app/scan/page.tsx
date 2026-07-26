"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2 } from "lucide-react";
import CameraCapture from "@/components/CameraCapture";
import Button from "@/components/ui/Button";
import { useToast } from "@/components/ToastProvider";
import { loadScans, saveScan } from "@/lib/storage";
import { RawMeasurement } from "@/lib/snapmeasure";

type Step = "intro" | "front" | "side" | "analyzing" | "result" | "error";

const STEP_ORDER: Step[] = ["intro", "front", "side", "analyzing", "result"];

export default function ScanPage() {
  const router = useRouter();
  const { notify } = useToast();
  const [step, setStep] = useState<Step>("intro");
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<RawMeasurement | null>(null);
  const [capturedAt, setCapturedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [frontPhoto, setFrontPhoto] = useState<string | null>(null);

  async function runAnalysis(sidePhoto: string) {
    setStep("analyzing");
    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photos: { front: frontPhoto ?? "captured-front", side: sidePhoto },
          history: loadScans(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.message ?? "SnapMeasure could not read those photos.");
        setStep("error");
        notify("error", "That scan didn't go through.");
        return;
      }
      setResult(data as RawMeasurement);
      setStep("result");
      notify("success", "Measurements are in.");
    } catch {
      setErrorMessage("The connection to SnapMeasure dropped mid-scan. Check your connection and try again.");
      setStep("error");
      notify("error", "Connection dropped during the scan.");
    }
  }

  function handleSave() {
    if (!result) return;
    saveScan({
      id: crypto.randomUUID(),
      capturedAt: new Date(capturedAt).toISOString(),
      heightCm: result.heightCm,
      chestCm: result.chestCm,
      waistCm: result.waistCm,
      inseamCm: result.inseamCm,
      size: result.size,
    });
    notify("success", "Saved to the doorframe.");
    router.push("/timeline");
  }

  const currentIndex = STEP_ORDER.indexOf(step === "error" ? "side" : step);

  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink">Scan &amp; Verify</h1>
      <p className="mt-2 text-graphite">
        Two photos, held steady, in even light. SnapMeasure does the rest.
      </p>

      <ol className="mt-6 flex items-center gap-2" aria-label="Scan progress">
        {STEP_ORDER.slice(1).map((label, index) => (
          <li key={label} className="flex-1">
            <div
              className={`h-1.5 rounded-full transition-colors duration-300 ${
                index <= currentIndex - 1 ? "bg-pine" : "bg-ink/10"
              }`}
            />
          </li>
        ))}
      </ol>

      {step === "intro" && (
        <div className="mt-8 rounded-xl2 border border-ink/15 bg-white/40 p-6">
          <p className="leading-relaxed text-ink">
            Stand your kid against a plain wall, phone or laptop camera at chest height, about six
            feet back. You will take one photo facing the camera and one from the side. No tape
            measure, no guessing at the tag.
          </p>
          <Button onClick={() => setStep("front")} className="mt-6">
            Begin
          </Button>
        </div>
      )}

      {step === "front" && (
        <div className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">Facing the camera</h2>
          <p className="mt-1 text-graphite">Arms relaxed at the sides, feet together, looking straight ahead.</p>
          <div className="mt-4">
            <CameraCapture
              instructions="Center your kid in the frame, then capture."
              onConfirm={(dataUrl) => {
                setFrontPhoto(dataUrl);
                setStep("side");
              }}
              onCancel={() => setStep("intro")}
            />
          </div>
        </div>
      )}

      {step === "side" && (
        <div className="mt-8">
          <h2 className="font-display text-xl font-semibold text-ink">From the side</h2>
          <p className="mt-1 text-graphite">Turn 90 degrees, same spot, same distance from the wall.</p>
          <div className="mt-4">
            <CameraCapture
              instructions="Center your kid in the frame, then capture."
              onConfirm={runAnalysis}
              onCancel={() => setStep("front")}
            />
          </div>
        </div>
      )}

      {step === "analyzing" && (
        <div className="mt-8 flex flex-col items-center gap-3 rounded-xl2 border border-ink/15 bg-white/40 p-10 text-center">
          <Loader2 className="animate-spin text-pine" size={28} aria-hidden="true" />
          <p className="font-mono text-sm text-graphite">Reading the photos against SnapMeasure&apos;s model…</p>
        </div>
      )}

      {step === "error" && (
        <div className="mt-8 rounded-xl2 border border-berry/30 bg-berry/5 p-6">
          <p className="leading-relaxed text-ink">{errorMessage}</p>
          <Button onClick={() => setStep("front")} variant="secondary" className="mt-6">
            Retake photos
          </Button>
        </div>
      )}

      {step === "result" && result && (
        <div className="mt-8 rounded-xl2 border border-pine/25 bg-pine/5 p-6">
          <div className="flex items-center gap-2 font-mono text-sm text-graphite">
            <CheckCircle2 size={16} className="text-pine" aria-hidden="true" />
            Measurements are in
          </div>
          <dl className="mt-4 grid grid-cols-2 gap-4 font-mono text-ink sm:grid-cols-4">
            <div>
              <dt className="text-xs text-graphite">Height</dt>
              <dd className="text-lg font-semibold">{result.heightCm} cm</dd>
            </div>
            <div>
              <dt className="text-xs text-graphite">Chest</dt>
              <dd className="text-lg font-semibold">{result.chestCm} cm</dd>
            </div>
            <div>
              <dt className="text-xs text-graphite">Waist</dt>
              <dd className="text-lg font-semibold">{result.waistCm} cm</dd>
            </div>
            <div>
              <dt className="text-xs text-graphite">Inseam</dt>
              <dd className="text-lg font-semibold">{result.inseamCm} cm</dd>
            </div>
          </dl>
          <p className="mt-4 text-ink">
            Estimated size: <span className="font-mono font-semibold">{result.size}</span>
          </p>

          <label className="mt-6 block text-sm text-graphite" htmlFor="captured-at">
            Date this measurement is from
          </label>
          <input
            id="captured-at"
            type="date"
            value={capturedAt}
            onChange={(event) => setCapturedAt(event.target.value)}
            className="mt-1 rounded-md border border-ink/20 bg-white px-3 py-2 font-mono text-sm text-ink focus-visible:border-pine"
          />

          <div className="mt-6 flex flex-wrap gap-3">
            <Button onClick={handleSave}>Save to the doorframe</Button>
            <Button
              variant="secondary"
              onClick={() => {
                setFrontPhoto(null);
                setResult(null);
                setStep("front");
              }}
            >
              Scan again
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
