// Цели Яндекс Метрики. Номер счётчика задаёт MetrikaHits при запуске; без Метрики вызовы ничего не делают.
type Ym = (id: number, method: string, ...args: unknown[]) => void;

let counterId = 0;
export const setMetrikaId = (id: string) => {
  counterId = Number(id) || 0;
};

export function reachGoal(goal: string, params?: Record<string, unknown>) {
  if (typeof window === "undefined" || !counterId) return;
  (window as unknown as { ym?: Ym }).ym?.(counterId, "reachGoal", goal, params);
}
