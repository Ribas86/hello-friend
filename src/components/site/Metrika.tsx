import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { setMetrikaId } from "@/lib/metrika";

type Ym = (id: number, method: string, ...args: unknown[]) => void;

/** Сайт открывает страницы без перезагрузки, поэтому каждый переход отправляем в Метрику сами.
    Первую страницу Метрика считает при инициализации, её пропускаем. */
export function MetrikaHits({ id }: { id: string }) {
  setMetrikaId(id);
  const href = useRouterState({ select: (s) => s.location.href });
  const prev = useRef<string | null>(null);
  useEffect(() => {
    if (prev.current !== null && prev.current !== href) {
      const ym = (window as unknown as { ym?: Ym }).ym;
      ym?.(Number(id), "hit", window.location.href, {
        title: document.title,
        referer: window.location.origin + prev.current,
      });
    }
    prev.current = href;
  }, [href, id]);
  return null;
}

const KEY = "cookie-notice-ok";

/** Уведомление о cookie при первом визите (сайт использует Яндекс Метрику). */
export function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    try {
      setShow(!window.localStorage.getItem(KEY));
    } catch {
      setShow(true);
    }
  }, []);
  if (!show) return null;
  const close = () => {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {
      /* без хранилища просто скрываем до перезагрузки */
    }
    setShow(false);
  };
  return (
    <div
      role="region"
      aria-label="Уведомление о cookie"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl items-center gap-3 rounded-xl border bg-card p-3 text-[13px] leading-snug shadow-card sm:gap-5 sm:p-4 sm:text-sm"
    >
      <p className="text-muted-foreground">
        Мы используем cookie и Яндекс Метрику для статистики посещений. Продолжая работу с сайтом,
        вы соглашаетесь с этим.{" "}
        <Link to="/privacy" className="text-primary underline-offset-2 hover:underline">
          Подробнее
        </Link>
      </p>
      <button type="button" onClick={close} className="btn btn-primary shrink-0 px-4 py-2">
        Понятно
      </button>
    </div>
  );
}
