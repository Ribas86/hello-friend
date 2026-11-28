import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Обрезка описания для поисковиков по границе слова. */
export function clip(text: string, max = 160): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  return (
    cut
      .slice(0, cut.lastIndexOf(" ") > 80 ? cut.lastIndexOf(" ") : cut.length)
      .replace(/[,.;:—-]+$/, "") + "…"
  );
}

/** Длина заголовка, после которой Яндекс обычно обрезает его в выдаче. */
export const TITLE_MAX = 70;

/**
 * Заголовок страницы для поиска: с названием компании в конце, если помещается.
 * Длинный заголовок отдаём без «— Центр Квэлити», чтобы Яндекс не обрезал смысловую часть.
 */
export function pageTitle(title: string, brand = "Центр Квэлити"): string {
  const full = `${title} — ${brand}`;
  return full.length > TITLE_MAX ? title : full;
}
