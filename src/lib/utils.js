/**
 * Class Name Helper (`cn`)
 * ------------------------
 * Combines conditional Tailwind CSS class names cleanly and resolves
 * conflicting utility classes (e.g. "p-2 p-4" becomes "p-4").
 */
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}
