"use client";

import { useState } from "react";
import { toast } from "sonner";
import { DownloadIcon, Loader2Icon, Share2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { loadSlipFonts } from "@/components/slip-fonts";

const SCALE = 3;

/** A small deterministic noise source, so the grain looks the same each time. */
function grain(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Make the clean slip look like a phone photo of the printed sheet: warm paper,
 * a slight tilt on a table, uneven light and a little sensor grain.
 */
function photoLook(source: HTMLCanvasElement): HTMLCanvasElement {
  const margin = Math.round(source.width * 0.05);
  const out = document.createElement("canvas");
  out.width = source.width + margin * 2;
  out.height = source.height + margin * 2;
  const ctx = out.getContext("2d");
  if (!ctx) return source;

  // The table under the sheet.
  const table = ctx.createLinearGradient(0, 0, out.width, out.height);
  table.addColorStop(0, "#77706a");
  table.addColorStop(1, "#57514c");
  ctx.fillStyle = table;
  ctx.fillRect(0, 0, out.width, out.height);

  // The sheet, warmed to paper and tilted a touch.
  const paper = document.createElement("canvas");
  paper.width = source.width;
  paper.height = source.height;
  const pctx = paper.getContext("2d");
  if (!pctx) return source;
  pctx.drawImage(source, 0, 0);
  pctx.globalCompositeOperation = "multiply";
  pctx.fillStyle = "#f3eee4";
  pctx.fillRect(0, 0, paper.width, paper.height);

  ctx.save();
  ctx.translate(out.width / 2, out.height / 2);
  ctx.rotate((-0.5 * Math.PI) / 180);
  ctx.shadowColor = "rgba(0,0,0,0.35)";
  ctx.shadowBlur = margin * 0.5;
  ctx.shadowOffsetY = margin * 0.12;
  ctx.drawImage(paper, -paper.width / 2, -paper.height / 2);
  ctx.restore();

  // Light falls from the top left; the far corner sits in the phone's shadow.
  const light = ctx.createRadialGradient(
    out.width * 0.3,
    out.height * 0.2,
    out.width * 0.1,
    out.width * 0.5,
    out.height * 0.55,
    out.height * 0.85,
  );
  light.addColorStop(0, "rgba(255,255,255,0.10)");
  light.addColorStop(0.6, "rgba(0,0,0,0)");
  light.addColorStop(1, "rgba(0,0,0,0.20)");
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, out.width, out.height);

  // Sensor grain.
  const image = ctx.getImageData(0, 0, out.width, out.height);
  const random = grain(out.width * 31 + out.height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (random() - 0.5) * 14;
    data[i] += n;
    data[i + 1] += n;
    data[i + 2] += n;
  }
  ctx.putImageData(image, 0, 0);
  return out;
}

async function buildImage(targetId: string, photo: boolean): Promise<Blob> {
  const node = document.getElementById(targetId);
  if (!node) throw new Error("The slip is not on the page yet.");

  const [{ default: html2canvas }] = await Promise.all([
    import("html2canvas-pro"),
    loadSlipFonts(),
  ]);
  const clean = await html2canvas(node, {
    scale: SCALE,
    backgroundColor: "#ffffff",
    logging: false,
  });
  const canvas = photo ? photoLook(clean) : clean;
  const type = photo ? "image/jpeg" : "image/png";

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Could not make the image"))),
      type,
      0.9,
    ),
  );
}

/**
 * Saves (or shares) the slip as a phone-sized picture, ready to post in the
 * group. With `photo` it looks like a phone photo of the printed sheet.
 */
export function SlipImageButton({
  targetId,
  fileBase,
  label,
  mode = "download",
  photo = true,
  beforeExport,
  variant = "default",
  size = "sm",
  className,
}: {
  targetId: string;
  fileBase: string;
  label: string;
  mode?: "download" | "share";
  photo?: boolean;
  /** Runs first; returning false cancels the export. */
  beforeExport?: () => Promise<boolean>;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      if (beforeExport && !(await beforeExport())) return;
      const blob = await buildImage(targetId, photo);
      const fileName = `${fileBase}.${photo ? "jpg" : "png"}`;

      if (mode === "share") {
        const file = new File([blob], fileName, { type: blob.type });
        if (
          typeof navigator !== "undefined" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] })
        ) {
          await navigator.share({ files: [file], title: fileName });
          return;
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast.success("Image saved");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not make the image";
      if (message.toLowerCase().includes("abort")) return;
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={run}
      disabled={busy}
    >
      {busy ? (
        <Loader2Icon className="animate-spin" />
      ) : mode === "share" ? (
        <Share2Icon />
      ) : (
        <DownloadIcon />
      )}
      {label}
    </Button>
  );
}
