import { useLayoutEffect, useRef, useState } from "preact/hooks";
import templateUrl from "../../assets/a4-14.pdf?url";
import { UrlHandler } from "../../boot/url-handler.tsx";
import type { State } from "../../boot/url-state.ts";
import {
  a4LabelsCodec,
  MAX_FONT_SIZE,
  MAX_LABEL_LENGTH,
  MIN_FONT_SIZE,
  type A4LabelsState,
} from "./state.ts";
import "./a4-labels.css";

const labelSlots = Array.from({ length: 14 }, (_, index) => index);

export function A4Labels() {
  return (
    <UrlHandler codec={a4LabelsCodec} debounceMs={200}>
      {(state) => <LabelEditor state={state} />}
    </UrlHandler>
  );
}

function LabelEditor({
  state: [{ text, fontSize, alignment }, setState],
}: {
  state: State<A4LabelsState>;
}) {
  const preview = useRef<HTMLDivElement>(null);
  const previewText = useRef<HTMLParagraphElement>(null);
  const [overflows, setOverflows] = useState(false);

  useLayoutEffect(() => {
    const label = preview.current;
    const content = previewText.current;
    if (!label || !content) return;

    const checkFit = () =>
      setOverflows(content.getBoundingClientRect().height > label.getBoundingClientRect().height);
    checkFit();
    const observer = new ResizeObserver(checkFit);
    observer.observe(label);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      class="a4-labels-layout"
      style={{ "--a4-labels-font-size": fontSize, "--a4-labels-text-align": alignment }}
    >
      <div class="a4-labels-controls">
        <h1>A4 labels</h1>
        <label for="a4-labels-text">Label text</label>
        <textarea
          id="a4-labels-text"
          rows={4}
          maxLength={MAX_LABEL_LENGTH}
          value={text}
          onInput={(event) => {
            const nextText = event.currentTarget.value;
            setState((previous) => ({ ...previous, text: nextText }));
          }}
        />
        <div class="a4-labels-font">
          <label for="a4-labels-size">Font size</label>
          <input
            id="a4-labels-size"
            type="range"
            min={MIN_FONT_SIZE}
            max={MAX_FONT_SIZE}
            value={fontSize}
            aria-valuetext={`${fontSize} pt`}
            onInput={(event) => {
              const nextSize = event.currentTarget.valueAsNumber;
              setState((previous) => ({ ...previous, fontSize: nextSize }));
            }}
          />
          <span aria-hidden="true">{fontSize} pt</span>
        </div>
        <fieldset class="a4-labels-alignment">
          <legend>Alignment</legend>
          {(["center", "left"] as const).map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="a4-labels-alignment"
                value={option}
                checked={alignment === option}
                onChange={() => setState((previous) => ({ ...previous, alignment: option }))}
              />
              {option === "center" ? "Centre" : "Left"}
            </label>
          ))}
        </fieldset>
        <h2>Label preview</h2>
        <div ref={preview} class="a4-labels-label">
          <p ref={previewText} class="a4-labels-content">
            {text}
          </p>
        </div>
        {overflows && (
          <p class="error" role="status">
            The text is too tall for one label. Reduce the font size or shorten the text.
          </p>
        )}
        <p>
          <button type="button" disabled={!text.trim() || overflows} onClick={() => window.print()}>
            Print sheet
          </button>
        </p>
        <p class="muted">
          Use A4 paper and 100% scale. Turn off headers and footers if shown. Choose Save as PDF in
          the print dialog to keep a printable copy.
        </p>
        <a href={templateUrl}>Blank template (PDF)</a>
      </div>
      <section aria-labelledby="a4-labels-sheet-title">
        <h2 id="a4-labels-sheet-title" class="a4-labels-sheet-heading">
          Sheet preview
        </h2>
        <div class="a4-labels-sheet" aria-hidden="true">
          <div class="a4-labels-grid">
            {labelSlots.map((slot) => (
              <div key={slot} class="a4-labels-label">
                <p class="a4-labels-content">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
