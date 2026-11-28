import { describe, expect, it } from "vitest";
import { canonicalRedirect } from "./canonical-path";

describe("canonicalRedirect", () => {
  it("убирает косую черту в конце", () => {
    expect(canonicalRedirect("/services/", "")).toBe("/services");
    expect(canonicalRedirect("/articles//", "?utm_source=x")).toBe("/articles?utm_source=x");
  });
  it("приводит к строчным буквам", () => {
    expect(canonicalRedirect("/Services", "")).toBe("/services");
    expect(canonicalRedirect("/SERVICES/montazh/", "")).toBe("/services/montazh");
  });
  it("не трогает правильные адреса и главную", () => {
    expect(canonicalRedirect("/", "")).toBeNull();
    expect(canonicalRedirect("/services/montazh", "?a=1")).toBeNull();
  });
  it("не трогает файлы", () => {
    expect(canonicalRedirect("/assets/index-Bx3K.js", "")).toBeNull();
    expect(canonicalRedirect("/media/ABC", "")).toBeNull();
    expect(canonicalRedirect("/Robots.txt", "")).toBeNull();
    expect(canonicalRedirect("/_serverFn/Abc", "")).toBeNull();
  });
});
