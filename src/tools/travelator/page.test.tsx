// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/preact";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Travelator } from "./page.tsx";

let nextFrame: FrameRequestCallback | undefined;
let reducedMotion = false;

beforeEach(() => {
  nextFrame = undefined;
  reducedMotion = false;
  vi.spyOn(window, "matchMedia").mockImplementation(
    () => ({ matches: reducedMotion }) as MediaQueryList,
  );
  vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
    nextFrame = callback;
    return 1;
  });
  vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {
    nextFrame = undefined;
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function frame(milliseconds: number) {
  act(() => nextFrame?.(milliseconds));
}

it("runs, pauses, resumes and restarts both walkers using one looping clock", () => {
  render(<Travelator />);
  const before = within(screen.getByRole("region", { name: "Tie before the travelator" }));
  const on = within(screen.getByRole("region", { name: "Tie on the travelator" }));
  frame(0);
  frame(2500);
  expect(before.getByText("Tying · stationary")).toBeTruthy();
  expect(on.getByText("Tying · still moving")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  expect(nextFrame).toBeUndefined();
  expect(screen.getByText("2.5 s elapsed")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  frame(10000);
  frame(13100);
  expect(on.getByText("Arrived")).toBeTruthy();
  expect(before.getByText("Walking")).toBeTruthy();
  frame(13600);
  expect(before.getByText("Arrived")).toBeTruthy();
  frame(14700);
  expect(before.getByRole("img").getAttribute("aria-label")).toContain("0.3 metres");
  expect(on.getByRole("img").getAttribute("aria-label")).toContain("0.3 metres");
  fireEvent.click(screen.getByRole("button", { name: "Restart both" }));
  expect(before.getByRole("img").getAttribute("aria-label")).toContain("0.0 metres");
  expect(on.getByRole("img").getAttribute("aria-label")).toContain("0.0 metres");
});

it("starts paused for reduced motion and lets scrubbing inspect both journeys", () => {
  reducedMotion = true;
  render(<Travelator />);
  expect(nextFrame).toBeUndefined();
  expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
  fireEvent.input(screen.getByRole("slider", { name: "Scrub time" }), {
    target: { value: "5.6" },
  });
  expect(screen.getAllByText("Arrived")).toHaveLength(1);
  fireEvent.click(screen.getByRole("button", { name: "Play" }));
  frame(0);
  frame(100);
  fireEvent.input(screen.getByRole("slider", { name: "Scrub time" }), {
    target: { value: "2.5" },
  });
  expect(nextFrame).toBeUndefined();
  expect(screen.getByText("Tying · stationary")).toBeTruthy();
  expect(screen.getByText("Tying · still moving")).toBeTruthy();
});

it("cancels the animation when the tool unmounts", () => {
  const { unmount } = render(<Travelator />);
  expect(nextFrame).toBeTypeOf("function");
  unmount();
  expect(nextFrame).toBeUndefined();
});
