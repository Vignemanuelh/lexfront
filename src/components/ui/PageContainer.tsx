import React from "react";
import { cn } from "@/lib/cn";

export interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
  maxWidth?: "max-w-3xl" | "max-w-4xl" | "max-w-5xl" | "max-w-6xl";
}

/**
 * PageContainer : conteneur standard d'alignement pour toutes les pages citoyennes de LexBénin.
 */
export default function PageContainer({
  children,
  className = "",
  maxWidth = "max-w-4xl",
}: PageContainerProps) {
  return (
    <div
      data-testid="page-container"
      className={cn(
        "w-full mx-auto px-4 sm:px-6 py-10 sm:py-16 flex flex-col items-center",
        maxWidth,
        className
      )}
    >
      {children}
    </div>
  );
}
