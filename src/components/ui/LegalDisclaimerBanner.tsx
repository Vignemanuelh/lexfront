import React from "react";
import Link from "next/link";
import { Scale } from "lucide-react";
import { LEGAL_DISCLAIMER_TEXT } from "@/lib/constants";
import { cn } from "@/lib/cn";

export interface LegalDisclaimerBannerProps {
  compact?: boolean;
  className?: string;
}

/**
 * LegalDisclaimerBanner : avertissement légal permanent (RG-JUR6 / RG-DESIGN7).
 */
export default function LegalDisclaimerBanner({
  compact = false,
  className,
}: LegalDisclaimerBannerProps) {
  return (
    <aside
      role="note"
      aria-label="Avertissement légal"
      data-testid="legal-disclaimer-banner"
      className={cn(
        "w-full flex items-center justify-center gap-2 text-ink-muted text-center",
        compact
          ? "text-[11px] leading-snug py-1"
          : "rounded-2xl border border-line bg-card-elevated px-4 py-3 text-xs leading-relaxed",
        className
      )}
    >
      <Scale className="w-3.5 h-3.5 shrink-0 text-accent-link" aria-hidden="true" />
      <span>
        {LEGAL_DISCLAIMER_TEXT}{" "}
        <Link href="/escalade" className="text-accent-link font-medium hover:underline whitespace-nowrap">
          Parler à un juriste
        </Link>
      </span>
    </aside>
  );
}
