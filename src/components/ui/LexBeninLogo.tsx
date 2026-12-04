import React from "react";
import BeninFlag from "./BeninFlag";

export interface LexBeninMarkProps {
  className?: string;
  monochrome?: boolean;
}

/**
 * Emblème minimaliste officiel de LexBénin :
 * balance d'équité bicolore alignée sur DESIGN.md (#0A0D14 / #FFFFFF + #0066C5 / #4EA3FF).
 */
export function LexBeninMark({
  className = "w-8 h-8",
  monochrome = false,
}: LexBeninMarkProps) {
  const accentFill = monochrome
    ? "fill-current"
    : "fill-[#0066C5] dark:fill-[#4EA3FF]";
  const primaryFill = monochrome ? "fill-current" : "fill-[#0A0D14] dark:fill-white";
  const primaryStroke = monochrome
    ? "stroke-current"
    : "stroke-[#0A0D14] dark:stroke-white";

  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Sommet du fléau */}
      <circle cx="20" cy="8" r="2.35" className={primaryFill} />

      {/* Mât, fléau et socle */}
      <path
        d="M20 10.2V31M12 31H28M8.5 13.5H31.5"
        className={primaryStroke}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Cordes de suspension (gauche & droite) */}
      <path
        d="M8.5 13.5L5 22.5H12L8.5 13.5ZM31.5 13.5L28 22.5H35L31.5 13.5Z"
        className={primaryStroke}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Plateau gauche (encre / blanc) */}
      <path
        d="M4.1 22.5H12.9C12.7 25.5 10.8 27 8.5 27C6.2 27 4.3 25.5 4.1 22.5Z"
        className={primaryFill}
      />

      {/* Plateau droit (bleu civique LexBénin #0066C5 / #4EA3FF) */}
      <path
        d="M27.1 22.5H35.9C35.7 25.5 33.8 27 31.5 27C29.2 27 27.3 25.5 27.1 22.5Z"
        className={accentFill}
      />
    </svg>
  );
}

export interface LexBeninLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showFlag?: boolean;
}

const SIZE_CLASSES: Record<
  NonNullable<LexBeninLogoProps["size"]>,
  { mark: string; text: string; flag: string }
> = {
  sm: {
    mark: "w-7 h-7",
    text: "text-xl",
    flag: "h-3 w-4.5",
  },
  md: {
    mark: "w-8 h-8 sm:w-9 sm:h-9",
    text: "text-xl sm:text-2xl md:text-3xl",
    flag: "h-3 w-4.5 sm:h-3.5 sm:w-5",
  },
  lg: {
    mark: "w-10 h-10 sm:w-11 sm:h-11",
    text: "text-3xl sm:text-4xl",
    flag: "h-4 w-6",
  },
};

/**
 * Verrou de marque horizontal LexBénin :
 * balance bicolore + mot-symbole éditorial bicolore (Newsreader) + drapeau officiel <BeninFlag />.
 */
export default function LexBeninLogo({
  className = "",
  size = "md",
  showFlag = true,
}: LexBeninLogoProps) {
  const tokens = SIZE_CLASSES[size];

  return (
    <span className={`inline-flex items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      <LexBeninMark
        className={`${tokens.mark} transition-transform duration-200 group-hover:scale-105`}
      />
      <span
        className={`font-editorial ${tokens.text} font-medium tracking-tight text-[#0A0D14] dark:text-white leading-none`}
      >
        <span>Lex</span>
        <span className="text-[#0066C5] dark:text-[#4EA3FF]">Bénin</span>
      </span>
      {showFlag && <BeninFlag className={`${tokens.flag} ml-0.5`} />}
    </span>
  );
}
