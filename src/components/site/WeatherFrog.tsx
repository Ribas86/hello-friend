import { useState } from "react";
import type { Scene } from "@/lib/weather";

type Props = { scene: Scene; isDay: boolean; temp: number };

/** Лягушка на левом углу карточки почасового прогноза, нога на ногу. Одета по погоде:
    мороз — шапка и шарф, дождь и гроза — зонтик, жаркое солнце — очки, ясная ночь — ночной колпак и сонные глаза.
    Живая: смотрит по сторонам, моргает, раздувает горловой мешок, качает ногой. По нажатию квакает и подпрыгивает. */
export function WeatherFrog({ scene, isDay, temp }: Props) {
  const [hop, setHop] = useState(0);
  const cold = temp <= 0;
  const wet = scene === "rain" || scene === "storm";
  const hot = isDay && temp >= 22 && (scene === "clear" || scene === "partly");
  const sleepy = !isDay && (scene === "clear" || scene === "partly");
  const hat = cold && !sleepy && !wet;

  return (
    <button
      type="button"
      aria-label="Лягушка-синоптик"
      title="Ква!"
      onClick={() => setHop((h) => h + 1)}
      className="frog absolute -top-[84px] left-1 z-10 h-[124px] w-[112px] cursor-pointer sm:left-4"
    >
      {/* зеркально: ноги свешиваются к углу карточки */}
      <span className="block h-full w-full -scale-x-100">
        <svg
          key={hop}
          viewBox="-10 -45 140 155"
          className={
            hop ? "frog-hop h-full w-full overflow-visible" : "h-full w-full overflow-visible"
          }
        >
          <defs>
            <radialGradient id="fg-skin" cx="38%" cy="30%" r="75%">
              <stop offset="0" stopColor="#8bd47a" />
              <stop offset="0.55" stopColor="#4fae55" />
              <stop offset="1" stopColor="#2f7a3a" />
            </radialGradient>
            <radialGradient id="fg-leg" cx="40%" cy="30%" r="80%">
              <stop offset="0" stopColor="#6cc164" />
              <stop offset="1" stopColor="#2d7536" />
            </radialGradient>
            <radialGradient id="fg-belly" cx="50%" cy="35%" r="70%">
              <stop offset="0" stopColor="#f4f7d8" />
              <stop offset="1" stopColor="#c9dfa5" />
            </radialGradient>
            <radialGradient id="fg-iris" cx="45%" cy="40%" r="60%">
              <stop offset="0" stopColor="#f3d46a" />
              <stop offset="1" stopColor="#b8862c" />
            </radialGradient>
            <linearGradient id="fg-umb" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffd25a" />
              <stop offset="1" stopColor="#f0a020" />
            </linearGradient>
          </defs>

          {/* тень на крае карточки */}
          <ellipse cx="62" cy="88" rx="34" ry="4" fill="#0b1a2b" opacity="0.22" />

          {/* нижняя нога */}
          <path
            d="M70 78 Q82 82 80 94 L78 102"
            stroke="url(#fg-leg)"
            strokeWidth="9"
            strokeLinecap="round"
            fill="none"
          />
          <Toes x={78} y={105} />

          <g className="frog-breathe">
            {/* тело */}
            <ellipse cx="60" cy="64" rx="29" ry="24" fill="url(#fg-skin)" />
            <ellipse cx="60" cy="71" rx="17" ry="14" fill="url(#fg-belly)" />
            {/* голова */}
            <ellipse cx="60" cy="38" rx="33" ry="21" fill="url(#fg-skin)" />
            {/* пятнышки */}
            <ellipse cx="38" cy="48" rx="3.2" ry="2.2" fill="#2f7a3a" opacity="0.45" />
            <ellipse cx="86" cy="50" rx="2.6" ry="1.8" fill="#2f7a3a" opacity="0.45" />
            <ellipse cx="80" cy="64" rx="3" ry="2" fill="#2f7a3a" opacity="0.4" />
            <ellipse cx="36" cy="66" rx="2.4" ry="1.7" fill="#2f7a3a" opacity="0.4" />

            {/* горловой мешок */}
            <ellipse
              className="frog-throat"
              cx="60"
              cy="52"
              rx="8"
              ry="3.4"
              fill="#dcebb4"
              opacity="0.85"
            />

            {hat && (
              <g>
                <path d="M44 26 Q46 6 60 5 Q74 6 76 26 Z" fill="#d9413b" />
                <path
                  d="M47 14 L73 14 M45 20 L75 20"
                  stroke="#f3f0e8"
                  strokeWidth="2.2"
                  opacity="0.8"
                />
                <rect x="42" y="23" width="36" height="7" rx="3.5" fill="#f3f0e8" />
                <circle cx="60" cy="3" r="5.5" fill="#f3f0e8" />
              </g>
            )}
            {sleepy && (
              <g>
                <path d="M44 26 Q50 2 80 -2 Q96 0 104 16 Q90 8 76 26 Z" fill="#3d5fb8" />
                <rect x="42" y="23" width="36" height="6" rx="3" fill="#e9eef8" />
                <circle cx="105" cy="18" r="4.5" fill="#e9eef8" />
              </g>
            )}

            {/* глаза: бугорки, золотая радужка, горизонтальный зрачок */}
            <circle cx="42" cy="22" r="12" fill="url(#fg-skin)" />
            <circle cx="78" cy="22" r="12" fill="url(#fg-skin)" />
            <circle cx="42" cy="22" r="8.5" fill="url(#fg-iris)" />
            <circle cx="78" cy="22" r="8.5" fill="url(#fg-iris)" />
            <g className={sleepy ? undefined : "frog-look"}>
              <ellipse cx="42" cy="22.5" rx="4.6" ry="3.8" fill="#141a12" />
              <ellipse cx="78" cy="22.5" rx="4.6" ry="3.8" fill="#141a12" />
            </g>
            <circle cx="39" cy="18.5" r="2" fill="#fff" opacity="0.9" />
            <circle cx="75" cy="18.5" r="2" fill="#fff" opacity="0.9" />
            {/* веки: моргают; ночью прикрыты наполовину */}
            {sleepy ? (
              <g>
                <path d="M33 22 A9 9 0 0 1 51 22 Z" fill="#4fae55" />
                <path d="M69 22 A9 9 0 0 1 87 22 Z" fill="#4fae55" />
              </g>
            ) : (
              <g className="frog-blink">
                <rect x="32" y="12" width="20" height="11" rx="5.5" fill="#4fae55" />
                <rect x="68" y="12" width="20" height="11" rx="5.5" fill="#4fae55" />
              </g>
            )}
            {hot && (
              <g>
                <rect x="30" y="15" width="24" height="14" rx="6" fill="#1b1f2a" />
                <rect x="66" y="15" width="24" height="14" rx="6" fill="#1b1f2a" />
                <path d="M54 21 Q60 17 66 21" stroke="#1b1f2a" strokeWidth="2.5" fill="none" />
                <path
                  d="M34 19 L40 17"
                  stroke="#fff"
                  strokeWidth="1.6"
                  opacity="0.6"
                  strokeLinecap="round"
                />
                <path
                  d="M70 19 L76 17"
                  stroke="#fff"
                  strokeWidth="1.6"
                  opacity="0.6"
                  strokeLinecap="round"
                />
              </g>
            )}

            {/* ноздри, щёки, рот */}
            <circle cx="56" cy="35" r="1" fill="#1f4d27" />
            <circle cx="64" cy="35" r="1" fill="#1f4d27" />
            <ellipse cx="34" cy="42" rx="5" ry="3" fill="#f29aa0" opacity="0.55" />
            <ellipse cx="86" cy="42" rx="5" ry="3" fill="#f29aa0" opacity="0.55" />
            <path
              d="M42 42 Q60 51 78 42"
              stroke="#1f4d27"
              strokeWidth="2.2"
              strokeLinecap="round"
              fill="none"
            />

            {cold && (
              <g>
                <path d="M30 51 Q60 61 90 51 L90 58 Q60 68 30 58 Z" fill="#d9413b" />
                <path
                  d="M38 54 L38 61 M50 57 L50 64 M62 58 L62 65 M74 57 L74 64 M84 54 L84 61"
                  stroke="#f3f0e8"
                  strokeWidth="2"
                  opacity="0.7"
                />
                <path d="M78 59 L84 79 L76 80 Z" fill="#c23a35" />
              </g>
            )}
          </g>

          {wet && (
            <g className="frog-umbrella">
              <path
                d="M36 56 Q26 60 24 57"
                stroke="url(#fg-leg)"
                strokeWidth="7"
                strokeLinecap="round"
                fill="none"
              />
              <path d="M24 60 L28 -14" stroke="#5b4636" strokeWidth="2.4" strokeLinecap="round" />
              <path
                d="M24 60 Q22 68 16 66"
                stroke="#5b4636"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M-12 -12 Q28 -52 68 -12 Q59 -18 50 -12 Q41 -18 32 -12 Q23 -18 14 -12 Q5 -18 -3 -12 Q-8 -16 -12 -12 Z"
                fill="url(#fg-umb)"
              />
              <path
                d="M28 -34 L14 -12 M28 -34 L32 -12 M28 -34 L50 -12"
                stroke="#c97a10"
                strokeWidth="1"
                opacity="0.6"
              />
              <circle cx="28" cy="-35" r="2" fill="#5b4636" />
              <circle cx="24" cy="57" r="4" fill="url(#fg-leg)" />
            </g>
          )}

          {/* верхняя нога: бедро через колено, голень с лапой качается */}
          <path
            d="M40 78 Q62 70 84 74"
            stroke="url(#fg-leg)"
            strokeWidth="11"
            strokeLinecap="round"
            fill="none"
          />
          {/* передние лапы: от плеч вдоль тела, кисти лежат на колене (в дождь левая держит зонтик) */}
          <g>
            {!wet && (
              <>
                <path
                  d="M36 54 Q26 66 40 73 Q50 76 58 72"
                  stroke="url(#fg-leg)"
                  strokeWidth="7.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <Hand x={60} y={71} />
              </>
            )}
            <path
              d="M85 54 Q95 66 84 72 Q80 73 76 71"
              stroke="url(#fg-leg)"
              strokeWidth="7.5"
              strokeLinecap="round"
              fill="none"
            />
            <Hand x={74} y={70} />
          </g>
          <g className="frog-swing">
            <path
              d="M84 74 Q94 82 96 94"
              stroke="url(#fg-leg)"
              strokeWidth="9"
              strokeLinecap="round"
              fill="none"
            />
            <Toes x={97} y={98} />
          </g>
        </svg>
      </span>
    </button>
  );
}

/** Кисть передней лапы: три пальца с подушечками. */
function Hand({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#3f9a4f">
      <ellipse cx={x} cy={y} rx="4.5" ry="3.5" />
      <circle cx={x + 4} cy={y - 3} r="1.8" />
      <circle cx={x + 5.5} cy={y + 0.5} r="1.8" />
      <circle cx={x + 4} cy={y + 3.5} r="1.8" />
    </g>
  );
}

/** Перепончатая лапка с круглыми подушечками на пальцах. */
function Toes({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#3f9a4f">
      <path d={`M${x - 2} ${y - 3} L${x - 9} ${y + 2} L${x} ${y + 4} L${x + 9} ${y + 3} Z`} />
      <circle cx={x - 9} cy={y + 2} r="2" />
      <circle cx={x} cy={y + 4.5} r="2" />
      <circle cx={x + 9} cy={y + 3} r="2" />
    </g>
  );
}
