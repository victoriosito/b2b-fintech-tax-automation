import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { round2 } from "@/lib/accounting-engine";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatMoney(
  amountBs: number,
  mode: "BS_OFICIAL" | "USD_REAL",
  tcReal: number
): string {
  if (mode === "BS_OFICIAL") {
    const absFormatted = Math.abs(amountBs).toLocaleString("es-BO", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${amountBs < 0 ? "-" : ""}Bs ${absFormatted}`;
  }

  const rate = tcReal > 0 ? tcReal : 13;
  const usd = round2(amountBs / rate);
  const absFormatted = Math.abs(usd).toLocaleString("es-BO", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${usd < 0 ? "-" : ""}USD ${absFormatted}`;
}
