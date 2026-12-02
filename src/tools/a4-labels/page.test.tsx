// @vitest-environment happy-dom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/preact";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { Router } from "wouter";
import { useMiniLocation, useMiniSearch } from "../../boot/hash-location.ts";
import { packState, readQueryState } from "../../boot/url-state.ts";
import { A4Labels } from "./page.tsx";
import { a4LabelsCodec, MAX_LABEL_LENGTH } from "./state.ts";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function renderLabels(search = "") {
  window.history.replaceState(null, "", `/#/a4-labels${search}`);
  render(
    <Router hook={useMiniLocation} searchHook={useMiniSearch}>
      <A4Labels />
    </Router>,
  );
}

it("previews the same multiline text on all 14 labels and opens the print dialog", async () => {
  const print = vi.fn();
  vi.stubGlobal("print", print);
  renderLabels("?note=keep");
  const user = userEvent.setup();
  const button = screen.getByRole<HTMLButtonElement>("button", { name: "Print sheet" });
  const centre = screen.getByRole<HTMLInputElement>("radio", { name: "Centre" });
  const left = screen.getByRole<HTMLInputElement>("radio", { name: "Left" });
  expect(button.disabled).toBe(true);
  expect(centre.checked).toBe(true);

  const text = "Café supplies\nRoom 2";
  fireEvent.input(screen.getByRole("textbox", { name: "Label text" }), { target: { value: text } });
  fireEvent.input(screen.getByRole("slider", { name: "Font size" }), { target: { value: "18" } });
  const sheet = screen.getByRole("region", { name: "Sheet preview" });
  const labelCopies = within(sheet).getAllByText("Café supplies Room 2");
  expect(labelCopies.map((label) => label.textContent)).toEqual(Array(14).fill(text));
  const allLabels = screen.getAllByText("Café supplies Room 2");
  expect(allLabels).toHaveLength(15);
  await user.click(left);
  expect(left.checked).toBe(true);
  for (const label of allLabels) {
    expect(
      label
        .closest<HTMLElement>(".a4-labels-layout")
        ?.style.getPropertyValue("--a4-labels-text-align"),
    ).toBe("left");
  }
  await user.click(button);
  expect(print).toHaveBeenCalledOnce();

  await waitFor(() => {
    const params = new URLSearchParams(window.location.hash.split("?")[1]);
    expect(params.get("note")).toBe("keep");
    expect(readQueryState(params, a4LabelsCodec)).toEqual({
      kind: "ok",
      state: { v: 1, text, fontSize: 18, alignment: "left" },
    });
  });

  const restored = packState({ v: 1, text: "Archive", fontSize: 12 });
  window.history.replaceState(null, "", `/#/a4-labels?s=${restored}`);
  window.dispatchEvent(new PopStateEvent("popstate"));
  await waitFor(() => expect(within(sheet).getAllByText("Archive")).toHaveLength(14));
  expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Label text" }).value).toBe(
    "Archive",
  );
  expect(screen.getByRole<HTMLInputElement>("slider", { name: "Font size" }).value).toBe("12");
  expect(centre.checked).toBe(true);
});

it("shows a warning and disables printing when the label content exceeds its height", () => {
  const getRect = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.matches(".a4-labels-content")) return new DOMRect(0, 0, 100, 50);
    if (this.matches(".a4-labels-label")) return new DOMRect(0, 0, 100, 38);
    return getRect.call(this);
  });

  renderLabels(`?s=${packState({ v: 1, text: "Tall text", fontSize: 36 })}`);
  expect(screen.getByRole("status").textContent).toContain("too tall");
  expect(screen.getByRole<HTMLButtonElement>("button", { name: "Print sheet" }).disabled).toBe(
    true,
  );
});

it.each([
  { v: 1, text: "X".repeat(MAX_LABEL_LENGTH + 1), fontSize: 14 },
  { v: 1, text: "Test", fontSize: 0 },
  { v: 1, text: "Test", fontSize: 14, alignment: "right" },
  { v: 2, text: "Test", fontSize: 14 },
])("offers recovery for invalid label state", (state) => {
  const search = `?s=${packState(state)}`;
  renderLabels(search);
  expect(screen.getByRole("link", { name: "Start fresh" })).toBeTruthy();
  expect(window.location.hash).toBe(`#/a4-labels${search}`);
});
