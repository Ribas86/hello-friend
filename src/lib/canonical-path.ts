/**
 * Канонический адрес страницы для поисковиков: без косой черты в конце и строчными буквами.
 * Возвращает адрес для постоянного редиректа (301) или null, если адрес уже правильный.
 * Файлы (/assets/…, /media/…, всё с точкой в последнем сегменте) не трогаем:
 * в именах собранных файлов бывают заглавные буквы.
 */
export function canonicalRedirect(pathname: string, search: string): string | null {
  if (
    pathname.startsWith("/assets/") ||
    pathname.startsWith("/media/") ||
    pathname.startsWith("/_")
  ) {
    return null;
  }
  const last = pathname.slice(pathname.lastIndexOf("/") + 1);
  if (last.includes(".")) return null;
  let p = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (p === "") p = "/";
  p = p.toLowerCase();
  return p === pathname ? null : p + search;
}
