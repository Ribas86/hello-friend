import { describe, expect, it } from "vitest";
import { hideSources } from "./articles.functions";

describe("hideSources", () => {
  it("убирает раздел «Источники» в конце статьи", () => {
    const html =
      "<p>Текст</p><h2>Полезные ссылки</h2><ul><li>a</li></ul><h2>Источники</h2><p>Цены</p><ul><li>b</li></ul>";
    expect(hideSources(html)).toBe("<p>Текст</p><h2>Полезные ссылки</h2><ul><li>a</li></ul>");
  });
  it("оставляет разделы после «Источников»", () => {
    const html = '<h2 id="s">Источники</h2><ul><li>b</li></ul><h2>Ещё</h2><p>x</p>';
    expect(hideSources(html)).toBe("<h2>Ещё</h2><p>x</p>");
  });
  it("не трогает статью без источников", () => {
    expect(hideSources("<p>Без источников</p>")).toBe("<p>Без источников</p>");
  });
});
