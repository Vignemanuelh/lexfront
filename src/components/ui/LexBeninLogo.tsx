import React from "react";
import BeninFlag from "./BeninFlag";

export interface LexBeninMarkProps {
  className?: string;
}

/**
 * Emblème vectoriel officiel de LexBénin :
 * bouclier civique (#0F2942 jour / #0066C5 nuit) + balance d'équité + étincelle numérique (#FCD116).
 */
export function LexBeninMark({ className = "w-8 h-8" }: LexBeninMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {/* Bouclier civique principal */}
      <path
        d="M20 3.5L33.5 8.2V19.5C33.5 28.1 27.6 33.8 20 36.5C12.4 33.8 6.5 28.1 6.5 19.5V8.2L20 3.5Z"
        className="fill-[#0F2942] dark:fill-[#0066C5] stroke-[#1D4E89]/30 dark:stroke-[#60A5FA]/55"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />

      {/* Étincelle numérique / IA en Jaune Savane (#FCD116) */}
      <path
        d="M20 7.1L21 10.2L24.1 11.2L21 12.2L20 15.3L19 12.2L15.9 11.2L19 10.2L20 7.1Z"
        fill="#FCD116"
      />

      {/* Mât, fléau horizontal et socle de la balance */}
      <path
        d="M20 17.4V29M14.4 29.1H25.6M11.6 17.4H28.4"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Plateaux gauche et droit avec suspension */}
      <path
        d="M11.6 17.4L9 22.8H14.2L11.6 17.4ZM28.4 17.4L25.8 22.8H31L28.4 17.4Z"
        stroke="#FFFFFF"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 22.8H14.7C14.5 25.4 13.2 26.3 11.6 26.3C10 26.3 8.7 25.4 8.5 22.8ZM25.3 22.8H31.5C31.3 25.4 30 26.3 28.4 26.3C26.8 26.3 25.5 25.4 25.3 22.8Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export interface LexBeninLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  showFlag?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<LexBeninLogoProps["size"]>, { mark: string; text: string; flag: string }> = {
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
 * Verrou de marque horizontal LexBénin ([Emblème] LexBénin [Drapeau officiel])
 * aligné sur la typographie éditoriale Newsreader de DESIGN.md.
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
        className={`font-editorial ${tokens.text} font-normal tracking-tight text-[#0A0D14] dark:text-white leading-none`}
      >
        LexBénin
      </span>
      {showFlag && <BeninFlag className={`${tokens.flag} ml-0.5`} />}
    </span>
  );
}
