import { useEffect, useRef } from "react";
import type { Scene } from "@/lib/weather";

/** Анимация неба под текущую погоду: облака, дождь, снег, туман, молнии, звёзды. */

type P = { x: number; y: number; z: number; s: number; v: number; ph: number };

export function WeatherSky({
  scene,
  isDay,
  power,
  wind,
}: {
  scene: Scene;
  isDay: boolean;
  power: number; // 0–1, сила осадков
  wind: number; // м/с
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const rnd = (a: number, b: number) => a + Math.random() * (b - a);
    const lean = Math.max(-0.6, Math.min(0.6, wind / 18)); // наклон осадков от ветра
    const area = (w * h) / (1440 * 800);

    const cloudCount = { clear: 0, partly: 4, cloudy: 9, fog: 5, rain: 9, snow: 8, storm: 10 }[
      scene
    ];
    const clouds: P[] = Array.from({ length: cloudCount }, () => ({
      x: rnd(-0.2, 1.1),
      y: rnd(-0.05, scene === "partly" ? 0.35 : 0.55),
      z: rnd(0.5, 1),
      s: rnd(160, 340),
      v: rnd(0.004, 0.012) * (1 + wind / 6),
      ph: rnd(0, 6.28),
    }));
    const dropN =
      scene === "rain" || scene === "storm" ? Math.round((120 + 380 * power) * area) : 0;
    const drops: P[] = Array.from({ length: dropN }, () => ({
      x: rnd(0, 1.2),
      y: rnd(0, 1),
      z: rnd(0.4, 1),
      s: rnd(12, 24),
      v: rnd(0.9, 1.3),
      ph: 0,
    }));
    const flakeN = scene === "snow" ? Math.round((90 + 260 * power) * area) : 0;
    const flakes: P[] = Array.from({ length: flakeN }, () => ({
      x: rnd(0, 1),
      y: rnd(0, 1),
      z: rnd(0.3, 1),
      s: rnd(1.2, 3.6),
      v: rnd(0.03, 0.07),
      ph: rnd(0, 6.28),
    }));
    const stars: P[] =
      !isDay && (scene === "clear" || scene === "partly")
        ? Array.from({ length: Math.round(140 * area) }, () => ({
            x: rnd(0, 1),
            y: rnd(0, 0.7),
            z: rnd(0.3, 1),
            s: rnd(0.5, 1.6),
            v: 0,
            ph: rnd(0, 6.28),
          }))
        : [];
    let flash = 0;
    let last = performance.now();
    let t = 0;

    const drawCloud = (cx: number, cy: number, r: number, alpha: number) => {
      const tint = isDay ? (scene === "storm" ? "70,78,92" : "255,255,255") : "120,130,150";
      for (let i = 0; i < 5; i++) {
        const ox = (i - 2) * r * 0.42;
        const oy = Math.sin(i * 1.7) * r * 0.12;
        const rr = r * (0.55 + 0.25 * Math.cos(i * 1.3));
        const g = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, rr);
        g.addColorStop(0, `rgba(${tint},${alpha})`);
        g.addColorStop(1, `rgba(${tint},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, rr, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt;
      ctx.clearRect(0, 0, w, h);

      // Солнце или луна
      if (scene === "clear" || scene === "partly") {
        const sx = w * (w < 640 ? 0.8 : 0.78);
        const sy = 150;
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, isDay ? 260 : 120);
        g.addColorStop(0, isDay ? "rgba(255,244,200,0.9)" : "rgba(235,240,255,0.85)");
        g.addColorStop(0.12, isDay ? "rgba(255,230,160,0.55)" : "rgba(220,228,255,0.25)");
        g.addColorStop(1, "rgba(255,230,160,0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      // Звёзды
      for (const s of stars) {
        const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.5 * s.z + s.ph));
        ctx.fillStyle = `rgba(255,255,255,${a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.s, 0, Math.PI * 2);
        ctx.fill();
      }
      // Облака
      const cloudAlpha =
        scene === "partly" ? 0.5 : scene === "fog" ? 0.35 : scene === "clear" ? 0 : 0.42;
      for (const c of clouds) {
        c.x += c.v * dt;
        if (c.x > 1.3) c.x = -0.3;
        const bob = Math.sin(t * 0.3 + c.ph) * 6;
        drawCloud(c.x * w, c.y * h + bob, c.s * c.z, cloudAlpha * c.z);
      }
      // Туман: полосы у земли
      if (scene === "fog") {
        for (let i = 0; i < 4; i++) {
          const y = h * (0.45 + i * 0.15) + Math.sin(t * 0.2 + i) * 10;
          const g = ctx.createLinearGradient(0, y - 80, 0, y + 80);
          g.addColorStop(0, "rgba(235,238,240,0)");
          g.addColorStop(0.5, "rgba(235,238,240,0.35)");
          g.addColorStop(1, "rgba(235,238,240,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, y - 80, w, 160);
        }
      }
      // Дождь
      if (drops.length) {
        ctx.lineCap = "round";
        for (const d of drops) {
          const speed = h * 1.6 * d.v * d.z;
          d.y += (speed * dt) / h;
          d.x += (lean * speed * dt) / w;
          if (d.y > 1.05) {
            d.y = rnd(-0.1, 0);
            d.x = rnd(-0.2, 1.2);
          }
          const len = d.s * d.z;
          ctx.strokeStyle = `rgba(210,225,240,${0.25 + 0.35 * d.z})`;
          ctx.lineWidth = 0.8 + d.z;
          ctx.beginPath();
          ctx.moveTo(d.x * w, d.y * h);
          ctx.lineTo(d.x * w - lean * len, d.y * h - len);
          ctx.stroke();
        }
      }
      // Снег
      for (const f of flakes) {
        f.y += f.v * f.z * dt * 2.2;
        f.x += (Math.sin(t * 0.8 + f.ph) * 0.012 + lean * 0.06) * dt * f.z;
        if (f.y > 1.03) {
          f.y = -0.03;
          f.x = rnd(0, 1);
        }
        if (f.x > 1.03) f.x = -0.03;
        if (f.x < -0.03) f.x = 1.03;
        ctx.fillStyle = `rgba(255,255,255,${0.45 + 0.5 * f.z})`;
        ctx.beginPath();
        ctx.arc(f.x * w, f.y * h, f.s * f.z, 0, Math.PI * 2);
        ctx.fill();
      }
      // Молнии
      if (scene === "storm") {
        if (flash <= 0 && Math.random() < dt * 0.25) flash = 1;
        if (flash > 0) {
          ctx.fillStyle = `rgba(230,235,255,${0.35 * flash})`;
          ctx.fillRect(0, 0, w, h);
          flash -= dt * 3;
        }
      }
      if (!reduce) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [scene, isDay, power, wind]);

  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
