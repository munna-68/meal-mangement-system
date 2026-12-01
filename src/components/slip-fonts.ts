import { Galada, Kalam, Tiro_Bangla } from "next/font/google";

/** The printed form text: a classic Bangla print face, like the paper slip. */
export const slipPrintFont = Tiro_Bangla({
  weight: "400",
  subsets: ["bengali", "latin"],
  display: "block",
});

/** The figures filled in on the form: a pen-like Bangla hand. */
export const slipHandFont = Galada({
  weight: "400",
  subsets: ["bengali", "latin"],
  display: "block",
});

/**
 * The guest "G": Galada's Latin capitals are a fancy script, so the letter is
 * written in a plain upright hand instead.
 */
export const slipLetterFont = Kalam({
  weight: "700",
  subsets: ["latin"],
  display: "block",
});

/**
 * Make sure both faces are loaded before the slip is rasterised, otherwise the
 * image can catch the fallback font.
 */
export async function loadSlipFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  const sample = "রুম ১২৩৪৫৬৭৮৯০ G";
  // Only the bundled face itself: next/font also lists a "… Fallback" face that
  // points at local(Arial) / local(Times New Roman). Those do not exist on
  // Android, and asking for them rejects with "A network error occurred.",
  // which used to cancel the whole export on phones.
  const primary = (family: string) => family.split(",")[0].trim();
  const loads = [
    document.fonts.load(`20px ${primary(slipPrintFont.style.fontFamily)}`, sample),
    document.fonts.load(`20px ${primary(slipHandFont.style.fontFamily)}`, sample),
    document.fonts.load(`700 20px ${primary(slipLetterFont.style.fontFamily)}`, "G"),
  ];
  // A font that will not load must never stop the slip being saved: wait at
  // most a few seconds, ignore failures, and draw with whatever is there.
  await Promise.race([
    Promise.allSettled(loads).then(() => document.fonts.ready),
    new Promise((resolve) => setTimeout(resolve, 4000)),
  ]);
}
