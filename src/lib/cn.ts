import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Fusionne conditionnellement des classes Tailwind CSS sans conflit de spécificité.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
