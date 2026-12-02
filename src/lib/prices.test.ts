import { describe, expect, it } from "vitest";
import { partitionWorks, splitPrice } from "./prices";

describe("splitPrice", () => {
  it("цена без «от»", () => {
    expect(splitPrice("Монтаж и подключение видеокамеры — 4 050 ₽")).toEqual({
      name: "Монтаж и подключение видеокамеры",
      price: "4 050 ₽",
    });
  });
  it("цена «от» с единицей", () => {
    expect(splitPrice("Прокладка кабеля в помещении — от 140 ₽ за метр")?.price).toBe(
      "от 140 ₽ за метр",
    );
  });
  it("тире внутри названия не мешает", () => {
    expect(splitPrice("Монтаж — подготовка и проверка — 2 310 ₽")?.name).toBe(
      "Монтаж — подготовка и проверка",
    );
  });
  it("строка без цены", () => {
    expect(splitPrice("Обследование объекта — при необходимости")).toBeNull();
  });
});

describe("partitionWorks", () => {
  it("делит на цены и прочее", () => {
    const r = partitionWorks(["Монтаж камер", "Настройка — 1 680 ₽"]);
    expect(r.plain).toEqual(["Монтаж камер"]);
    expect(r.priced).toHaveLength(1);
  });
});
