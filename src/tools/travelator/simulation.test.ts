import { describe, expect, it } from "vitest";
import { beforeJourney, createJourney, onJourney, sampleJourney, settings } from "./simulation.ts";

describe("travelator journeys", () => {
  it("uses the middle third and saves half the tying time at equal speeds", () => {
    expect(beforeJourney.travelatorStart).toBeCloseTo(settings.distance / 3);
    expect(beforeJourney.travelatorEnd).toBeCloseTo((settings.distance * 2) / 3);
    expect(beforeJourney.arrival).toBeCloseTo(6);
    expect(onJourney.arrival).toBeCloseTo(5.5);
    expect(sampleJourney(beforeJourney, 0).position).toBe(0);
    expect(sampleJourney(onJourney, 0).position).toBe(0);
  });

  it("stays still off the belt but moves at belt speed while tying on it", () => {
    for (const [journey, speed] of [
      [beforeJourney, 0],
      [onJourney, settings.travelatorSpeed],
    ] as const) {
      const stop = journey.segments.find((segment) => segment.tying)!;
      expect(stop.end - stop.start).toBeCloseTo(1);
      const first = sampleJourney(journey, stop.start + 0.1);
      const second = sampleJourney(journey, stop.start + 0.9);
      expect(first.tying).toBe(true);
      expect(second.tying).toBe(true);
      expect(second.position - first.position).toBeCloseTo(0.8 * speed);
      expect(second.onTravelator).toBe(speed > 0);
    }
  });

  it("walks faster on the belt and keeps both arrivals at the finish", () => {
    const first = sampleJourney(beforeJourney, 3);
    const second = sampleJourney(beforeJourney, 3.1);
    expect(first.onTravelator).toBe(true);
    expect(second.position - first.position).toBeCloseTo(0.28);
    expect(sampleJourney(onJourney, 5.6).arrived).toBe(true);
    expect(sampleJourney(beforeJourney, 5.6).arrived).toBe(false);
    for (const journey of [beforeJourney, onJourney]) {
      expect(sampleJourney(journey, journey.arrival)).toMatchObject({
        position: settings.distance,
        arrived: true,
        tying: false,
      });
      expect(sampleJourney(journey, 100).position).toBe(settings.distance);
      expect(sampleJourney(journey, -1).position).toBe(0);
      for (let time = 0; time < journey.arrival; time += 0.01) {
        const sample = sampleJourney(journey, time);
        expect(sample.position).toBeGreaterThanOrEqual(0);
        expect(sample.position).toBeLessThanOrEqual(settings.distance);
      }
      for (const segment of journey.segments.slice(0, -1)) {
        expect(sampleJourney(journey, segment.end).position).toBeCloseTo(segment.to);
      }
    }
  });

  it.each([0, 0.7, 1.4, 2.8])(
    "matches the time-saving formula at belt speed %s",
    (travelatorSpeed) => {
      const example = { distance: 150, walkingSpeed: 1.4, travelatorSpeed, tieDuration: 15 };
      const before = createJourney(example, "before");
      const on = createJourney(example, "on");
      expect(before.arrival - on.arrival).toBeCloseTo(
        (travelatorSpeed / (example.walkingSpeed + travelatorSpeed)) * example.tieDuration,
      );
    },
  );

  it("rejects a stop that would carry the walker off the travelator", () => {
    expect(() => createJourney({ ...settings, tieDuration: 10 }, "on")).toThrow(/before the end/);
  });
});
