import { useSite } from "@/lib/use-site";
import { Link } from "@tanstack/react-router";
import { Mail, Menu, Phone, X } from "lucide-react";
import { LogoMark } from "./LogoMark";
import { useEffect, useState } from "react";
import { nav, region } from "@/lib/site";
import { DirectionLink } from "./media";

export function SiteHeader() {
  const { company, directions } = useSite();
  const [open, setOpen] = useState(false);
  const tel = company.phone ? `tel:${company.phone.replace(/[^+\d]/g, "")}` : null;
  // Переход происходит сразу, а меню закрывается чуть позже, чтобы было видно подсветку касания
  const closeSoon = () => window.setTimeout(() => setOpen(false), 180);
  // Пока меню открыто, страница под ним не прокручивается — прокручивается только само меню
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const prev = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = prev;
    };
  }, [open]);
  return (
    <header className="surface-ink sticky top-0 z-50 border-b border-ink-line/60 backdrop-blur">
      {tel && (
        // На ПК с полным меню контакты вынесены в тонкую строку над шапкой
        <div className="hidden border-b border-ink-line/40 xl:block">
          <div className="mx-auto flex h-9 max-w-7xl items-center justify-between gap-6 px-8 text-sm text-ink-muted">
            <span>{region.full}</span>
            <div className="flex items-center gap-6">
              {company.workHours && <span>{company.workHours}</span>}
              {company.email && (
                <a
                  href={`mailto:${company.email}`}
                  className="inline-flex items-center gap-1.5 align-middle hover:text-primary"
                >
                  <Mail className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                  {company.email}
                </a>
              )}
              <a
                href={tel}
                className="inline-flex items-center gap-2 font-semibold text-ink-foreground hover:text-primary"
              >
                <Phone
                  className="h-4 w-4 text-primary"
                  fill="currentColor"
                  strokeWidth={0}
                  aria-hidden="true"
                />
                {company.phone}
              </a>
            </div>
          </div>
        </div>
      )}
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-5 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-3" onClick={() => setOpen(false)}>
          <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <LogoMark className="h-7 w-7" />
          </span>
          <span className="whitespace-nowrap font-display text-xl font-bold leading-tight">
            {company.short}
            <span className="block text-xs font-medium tracking-widest text-ink-muted uppercase">
              системы безопасности
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1.5 xl:flex">
          {nav
            .filter((n) => n.to !== "/")
            .map((n) => (
              <div key={n.to} className="group relative">
                <Link
                  to={n.to}
                  className="nav-btn block whitespace-nowrap rounded-md border px-3.5 py-2.5 text-[15px]"
                  activeProps={{ className: "nav-btn-active" }}
                >
                  {n.short}
                </Link>
                {n.to === "/services" && directions.length > 0 && (
                  <div className="invisible absolute left-0 top-full z-50 w-72 rounded-lg border border-ink-line bg-ink-raised p-2 opacity-0 shadow-glow transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                    {directions.map((d) => (
                      <DirectionLink
                        key={d.slug}
                        slug={d.slug}
                        className="block rounded-md px-3 py-2 text-sm text-ink-muted hover:text-primary"
                      >
                        {d.title}
                      </DirectionLink>
                    ))}
                  </div>
                )}
              </div>
            ))}
        </nav>
        <div className="flex items-center gap-2">
          {tel && (
            <a
              href={tel}
              className="hidden shrink-0 text-right leading-tight hover:text-primary sm:block xl:hidden"
            >
              <span className="block whitespace-nowrap font-display text-lg font-bold">
                {company.phone}
              </span>
              {company.workHours && (
                <span className="block whitespace-nowrap text-xs text-ink-muted">
                  {company.workHours}
                </span>
              )}
            </a>
          )}
          {tel && (
            <a
              href={tel}
              aria-label={`Позвонить: ${company.phone}`}
              className="flex h-11 w-11 items-center justify-center rounded-md bg-primary text-primary-foreground sm:hidden"
            >
              <Phone className="h-5 w-5" fill="currentColor" strokeWidth={0} aria-hidden="true" />
            </a>
          )}
          <button
            aria-label="Меню"
            className="rounded-md p-2 text-ink-foreground xl:hidden"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        // onTouchStart нужен, чтобы iOS показывал подсветку :active при касании
        <nav
          className="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain border-t border-ink-line/60 px-5 pb-5 xl:hidden"
          onTouchStart={() => {}}
        >
          {nav.map((n) => (
            <div key={n.to}>
              <Link
                to={n.to}
                onClick={closeSoon}
                activeOptions={{ exact: n.to === "/" }}
                className="m-nav block border-b border-ink-line/40 py-3.5 text-base"
                activeProps={{ className: "m-nav-active" }}
              >
                {n.label}
              </Link>
              {n.to === "/services" &&
                directions.map((d) => (
                  <DirectionLink
                    key={d.slug}
                    slug={d.slug}
                    onClick={closeSoon}
                    className="m-nav block border-b border-ink-line/40 py-2.5 pl-4 text-sm text-ink-muted"
                  >
                    {d.title}
                  </DirectionLink>
                ))}
            </div>
          ))}
          <Link
            to="/calculator"
            onClick={() => setOpen(false)}
            className="btn btn-primary mt-4 w-full"
          >
            Получить расчёт
          </Link>
        </nav>
      )}
    </header>
  );
}
