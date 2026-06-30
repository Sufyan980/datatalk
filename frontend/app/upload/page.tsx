"use client";

import { useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { uploadDataset, getErrorMessage, UploadResponse } from "@/lib/api";
import { DataCellLoader } from "@/components/DataCellLoader";
import { SchemaPreview } from "@/components/SchemaPreview";

type Stage = "idle" | "uploading" | "confirm" | "error";

export default function UploadPage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [stage, setStage] = useState<Stage>("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setStage("uploading");
    setProgress(0);
    setError(null);

    try {
      const res = await uploadDataset(file, (pct) => setProgress(pct));
      setResult(res);
      setStage("confirm");
    } catch (err) {
      setError(getErrorMessage(err));
      setStage("error");
    }
  }, []);

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  }

  function onFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  }

  function reset() {
    setStage("idle");
    setResult(null);
    setError(null);
    setProgress(0);
  }

  return (
    <main className="min-h-screen bg-bg">
      <nav className="border-b border-border px-6 py-4 flex items-center justify-between max-w-3xl mx-auto">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent">
            <span className="w-2 h-2 rounded-[2px] bg-white" />
          </span>
          <span className="font-display text-text-primary font-semibold tracking-tight">
            DataTalk
          </span>
        </Link>
        <Link
          href="/dashboard"
          className="text-sm text-text-secondary hover:text-text-primary transition-colors"
        >
          Cancel
        </Link>
      </nav>

      <div className="max-w-3xl mx-auto px-6 py-12">
        {stage !== "confirm" && (
          <div className="mb-8" style={{ animation: "fadeup 0.4s ease-out" }}>
            <h1 className="font-display text-2xl font-semibold text-text-primary mb-1">
              Upload a dataset
            </h1>
            <p className="text-text-secondary text-sm">
              CSV or Excel, up to 15 MB.
            </p>
          </div>
        )}

        {/* IDLE: drag-and-drop zone */}
        {stage === "idle" && (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`glow-card rounded-2xl px-8 py-20 text-center cursor-pointer transition-colors ${
              isDragging ? "border-accent" : "hover:border-border-strong"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx"
              onChange={onFileSelect}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center mx-auto mb-4">
              <span className="w-3 h-3 rounded-[3px] bg-accent" />
            </div>
            <h2 className="font-display text-lg font-semibold text-text-primary mb-1.5">
              Drag and drop your file here
            </h2>
            <p className="text-text-secondary text-sm mb-5">
              or click to browse — .csv or .xlsx
            </p>
            <span className="inline-block bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors">
              Choose file
            </span>
          </div>
        )}

        {/* UPLOADING: progress */}
        {stage === "uploading" && (
          <div className="glow-card rounded-2xl px-8 py-16 text-center">
            <DataCellLoader className="text-accent justify-center mb-5 scale-150" />
            <h2 className="font-display text-lg font-semibold text-text-primary mb-1.5">
              Reading your file
            </h2>
            <p className="text-text-secondary text-sm mb-6">
              Detecting columns and data types…
            </p>
            <div className="max-w-xs mx-auto h-1.5 bg-surface rounded-full overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-200"
                style={{ width: `${Math.max(progress, 8)}%` }}
              />
            </div>
          </div>
        )}

        {/* ERROR */}
        {stage === "error" && (
          <div className="glow-card rounded-2xl px-8 py-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-error/15 flex items-center justify-center mx-auto mb-4">
              <span className="text-error text-lg">!</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-text-primary mb-1.5">
              We couldn&apos;t read that file
            </h2>
            <p className="text-error text-sm mb-6 max-w-sm mx-auto">{error}</p>
            <button
              onClick={reset}
              className="bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors"
            >
              Try a different file
            </button>
          </div>
        )}

        {/* CONFIRM: schema preview */}
        {stage === "confirm" && result && (
          <div style={{ animation: "fadeup 0.4s ease-out" }}>
            <div className="mb-6">
              <h1 className="font-display text-2xl font-semibold text-text-primary mb-1">
                We detected these columns
              </h1>
              <p className="text-text-secondary text-sm">
                <span className="font-data">{result.name}</span> ·{" "}
                {result.row_count.toLocaleString()} rows
              </p>
            </div>

            <SchemaPreview schema={result.schema} />

            <div className="flex items-center gap-3 mt-8">
              <button
                onClick={() => router.push("/dashboard")}
                className="flex-1 bg-accent hover:bg-accent-hover text-white font-medium rounded-lg px-5 py-3 text-sm transition-colors shadow-lg shadow-accent/25"
              >
                Looks good — go to dashboard
              </button>
              <button
                onClick={reset}
                className="text-text-secondary hover:text-text-primary text-sm font-medium px-4 py-3 transition-colors"
              >
                Upload another
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

