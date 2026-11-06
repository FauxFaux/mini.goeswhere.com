import { useEffect, useRef, useState } from "preact/hooks";
import {
  beforeJourney,
  cycleDuration,
  onJourney,
  sampleJourney,
  settings,
  type Journey,
} from "./simulation.ts";
import "./travelator.css";

export function Travelator() {
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [elapsed, setElapsed] = useState(0);
  const clock = useRef(0);

  useEffect(() => {
    if (!playing) return;
    let previous: number | undefined;
    let frame: number;
    function tick(now: number) {
      if (previous !== undefined) {
        clock.current = (clock.current + (now - previous) / 1000) % cycleDuration;
        setElapsed(clock.current);
      }
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function seek(time: number) {
    clock.current = time;
    setElapsed(time);
  }

  return (
    <div class="travelator">
      <h1>Travelator paradox</h1>
      <p>
        You need to tie your shoelace. Stop before the moving walkway, or stop walking while you’re
        on it?
      </p>
      <p class="muted">
        Both circles start together and walk at {settings.walkingSpeed} m/s. The travelator adds
        another {settings.travelatorSpeed} m/s and covers the middle third of the{" "}
        {settings.distance} m route. Each shoelace takes exactly {settings.tieDuration} second.
      </p>

      <div class="travelator-controls">
        <button onClick={() => setPlaying((value) => !value)}>{playing ? "Pause" : "Play"}</button>
        <button
          onClick={() => {
            seek(0);
            setPlaying(true);
          }}
        >
          Restart both
        </button>
        <span class="travelator-time" aria-live="off">
          {elapsed.toFixed(1)} s elapsed
        </span>
      </div>

      <Track title="Tie before the travelator" journey={beforeJourney} elapsed={elapsed} />
      <Track title="Tie on the travelator" journey={onJourney} elapsed={elapsed} />

      <label class="travelator-timeline">
        Scrub time
        <input
          type="range"
          min="0"
          max={cycleDuration}
          step="0.01"
          value={elapsed}
          aria-valuetext={`${elapsed.toFixed(2)} seconds`}
          onInput={(event) => {
            setPlaying(false);
            seek(event.currentTarget.valueAsNumber);
          }}
        />
      </label>
      <p class="muted travelator-loop-note">
        Repeats after both arrive. A ring around a circle means it’s tying a shoelace.
      </p>

      <p class="travelator-result">
        Tie on the travelator: arrive{" "}
        <strong>{(beforeJourney.arrival - onJourney.arrival).toFixed(1)} seconds earlier.</strong>
      </p>
      <h2>Why does it help?</h2>
      <p>
        Stopping on the floor costs the full second. On the travelator, you keep moving at 1.4 m/s
        while you tie. Those 1.4 metres would take only half a second to cover while walking at the
        combined 2.8 m/s, so your arrival is delayed by just half a second.
      </p>
      <p>
        For walking speed <var>v</var>, travelator speed <var>u</var>, and tying time <var>t</var>:
        <span class="travelator-formula">
          Time saved = <var>ut</var> / (<var>v</var> + <var>u</var>)
        </span>
      </p>
      <p class="muted">
        This assumes you keep your usual walking pace on the travelator and finish tying before
        reaching its end. The faster you walk relative to the belt, the smaller the advantage.
      </p>
    </div>
  );
}

function Track({ title, journey, elapsed }: { title: string; journey: Journey; elapsed: number }) {
  const walker = sampleJourney(journey, elapsed);
  const status = walker.arrived
    ? "Arrived"
    : walker.tying
      ? walker.onTravelator
        ? "Tying · still moving"
        : "Tying · stationary"
      : walker.onTravelator
        ? "Walking + belt"
        : "Walking";
  // The belt's marks use the same clock and physical scale as the walkers.
  const beltOffset = (((elapsed * settings.travelatorSpeed) / journey.distance) * 840) % 28;
  return (
    <section class="travelator-track" aria-label={title}>
      <div class="travelator-track-heading">
        <h2>{title}</h2>
        <span class="travelator-arrival">Arrival: {journey.arrival.toFixed(1)} s</span>
      </div>
      <p class="travelator-status" aria-live="off">
        {status}
      </p>
      <div
        class="travelator-scene"
        role="img"
        aria-label={`${title}: ${status}, ${walker.position.toFixed(1)} metres of ${journey.distance}`}
      >
        <svg viewBox="0 0 840 100" preserveAspectRatio="none" aria-hidden="true">
          <path class="travelator-floor" d="M0 78H840" />
          <svg
            x="280"
            y="72"
            width="280"
            height="16"
            viewBox="0 0 280 16"
            overflow="hidden"
            preserveAspectRatio="none"
          >
            <rect class="travelator-belt" width="280" height="16" />
            {Array.from({ length: 12 }, (_, index) => (
              <path
                key={index}
                class="travelator-belt-mark"
                d={`M${(index - 1) * 28 + beltOffset} 2l8 6-8 6`}
              />
            ))}
          </svg>
          <path class="travelator-edge" d="M280 68v24M560 68v24M840 28v60" />
        </svg>
        <span
          class={`travelator-walker${walker.tying ? " travelator-tying" : ""}`}
          style={{ left: `${(walker.position / journey.distance) * 100}%` }}
          aria-hidden="true"
        >
          {walker.arrived ? "✓" : "→"}
        </span>
      </div>
      <div class="travelator-route-labels" aria-hidden="true">
        <span>Start</span>
        <span>Travelator →</span>
        <span>Finish</span>
      </div>
    </section>
  );
}
