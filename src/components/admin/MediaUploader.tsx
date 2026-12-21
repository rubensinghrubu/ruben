"use client";

import { useRef, useState } from "react";
import { upload as blobClientUpload } from "@vercel/blob/client";
import {
  Film,
  Image as ImageIcon,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";

interface MediaUploaderProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  kind: "image" | "video";
  clientBlobEnabled?: boolean;
  placeholder?: string;
  helperText?: string;
}

export function MediaUploader({
  label,
  value,
  onChange,
  kind,
  clientBlobEnabled = false,
  placeholder,
  helperText,
}: MediaUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");

  const accept =
    kind === "video"
      ? "video/mp4,video/webm,video/quicktime,video/x-m4v"
      : "image/jpeg,image/png,image/webp,image/gif,image/avif";

  const handleUpload = async (file: File) => {
    setError("");
    setUploading(true);
    setProgress(4);

    try {
      // Use direct browser -> Vercel Blob upload when configured (bypasses 4.5MB serverless limit)
      if (clientBlobEnabled) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const result = await blobClientUpload(`portfolio/${safeName}`, file, {
          access: "public",
          handleUploadUrl: "/api/admin/upload/blob",
          onUploadProgress: (evt) => {
            setProgress(Math.round(evt.percentage));
          },
        });
        onChange(result.url);
        setProgress(100);
        return;
      }

      // Otherwise stream via /api/admin/upload (local disk or Supabase Storage)
      await new Promise<void>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        const formData = new FormData();
        formData.append("file", file);

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            setProgress(Math.round((evt.loaded / evt.total) * 100));
          }
        };

        xhr.onload = () => {
          try {
            const payload = JSON.parse(xhr.responseText || "{}");
            if (xhr.status >= 200 && xhr.status < 300 && payload.url) {
              onChange(payload.url);
              resolve();
            } else {
              reject(new Error(payload.error || "Upload failed."));
            }
          } catch {
            reject(new Error("Upload failed with an unexpected server response."));
          }
        };

        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.open("POST", "/api/admin/upload");
        xhr.send(formData);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 600);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const onFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    handleUpload(file);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-zinc-200">{label}</label>
        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="inline-flex items-center gap-1 text-[11px] text-zinc-400 transition hover:text-red-400"
          >
            <Trash2 className="h-3 w-3" />
            Clear
          </button>
        )}
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          onFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`relative cursor-pointer rounded-xl border border-dashed p-4 transition ${
          dragging
            ? "border-[#e8a855] bg-[#e8a855]/10"
            : "border-white/15 bg-white/[0.02] hover:border-white/30 hover:bg-white/[0.04]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={(e) => onFiles(e.target.files)}
          className="hidden"
        />

        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-black/50 text-[#e8a855]">
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : kind === "video" ? (
              <Film className="h-4 w-4" />
            ) : (
              <UploadCloud className="h-4 w-4" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-zinc-200">
              {uploading
                ? `Uploading ${kind}… ${progress}%`
                : `Drop a ${kind} here or click to browse`}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {kind === "video"
                ? "MP4, WebM, or MOV. Large files use Vercel Blob when enabled."
                : "JPG, PNG, WebP, GIF, or AVIF (up to 15 MB)."}
            </p>
          </div>
        </div>

        {uploading && (
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[#e8a855] transition-all duration-150"
              style={{ width: `${Math.max(progress, 5)}%` }}
            />
          </div>
        )}
      </div>

      {/* URL input */}
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={
          placeholder ||
          (kind === "video"
            ? "Or paste YouTube, Vimeo, Instagram Reel, Drive, or MP4 URL"
            : "Or paste image URL (https://... or /samples/...)")
        }
        className="w-full rounded-lg border border-white/12 bg-black/40 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#e8a855]/60 focus:outline-none"
      />

      {helperText && <p className="text-[11px] text-zinc-500">{helperText}</p>}
      {error && <p className="text-xs text-red-400">{error}</p>}

      {/* Compact preview */}
      {value && kind === "image" && (
        <div className="overflow-hidden rounded-lg border border-white/10 bg-black/60 h-32 w-full">
          <img
            src={value}
            alt={label}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.opacity = "0.2";
            }}
          />
        </div>
      )}
      {!value && kind === "image" && (
        <div className="hidden items-center gap-1.5 text-[11px] text-zinc-500">
          <ImageIcon className="h-3.5 w-3.5" />
          No image selected
        </div>
      )}
    </div>
  );
}
