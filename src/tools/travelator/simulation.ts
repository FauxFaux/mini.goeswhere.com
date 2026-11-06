export interface JourneySettings {
  distance: number;
  walkingSpeed: number;
  travelatorSpeed: number;
  tieDuration: number;
}

export type Strategy = "before" | "on";

interface Segment {
  start: number;
  end: number;
  from: number;
  to: number;
  tying: boolean;
}

export interface Journey {
  segments: Segment[];
  arrival: number;
  distance: number;
  travelatorStart: number;
  travelatorEnd: number;
}

export const settings: JourneySettings = {
  distance: 8.4,
  walkingSpeed: 1.4,
  travelatorSpeed: 1.4,
  tieDuration: 1,
};

export function createJourney(settings: JourneySettings, strategy: Strategy): Journey {
  const { distance, walkingSpeed, travelatorSpeed, tieDuration } = settings;
  const travelatorStart = distance / 3;
  const travelatorEnd = (distance * 2) / 3;
  const segments: Segment[] = [];
  let time = 0;
  let position = 0;

  function add(to: number, duration: number, tying = false) {
    segments.push({ start: time, end: time + duration, from: position, to, tying });
    time += duration;
    position = to;
  }

  function walk(to: number, speed: number) {
    add(to, (to - position) / speed);
  }

  if (strategy === "before") {
    walk(distance * 0.3, walkingSpeed);
    add(position, tieDuration, true);
  }
  walk(travelatorStart, walkingSpeed);
  if (strategy === "on") {
    walk(travelatorStart + distance / 30, walkingSpeed + travelatorSpeed);
    const tieEnd = position + travelatorSpeed * tieDuration;
    if (tieEnd > travelatorEnd) {
      throw new Error("The shoelace must be tied before the end of the travelator.");
    }
    add(tieEnd, tieDuration, true);
  }
  walk(travelatorEnd, walkingSpeed + travelatorSpeed);
  walk(distance, walkingSpeed);

  return { segments, arrival: time, distance, travelatorStart, travelatorEnd };
}

export function sampleJourney(journey: Journey, elapsed: number) {
  const time = Math.max(0, elapsed);
  const segment = journey.segments.find((segment) => time < segment.end);
  const position = segment
    ? segment.from +
      ((segment.to - segment.from) * (time - segment.start)) / (segment.end - segment.start)
    : journey.distance;
  return {
    position,
    tying: segment?.tying ?? false,
    onTravelator: position >= journey.travelatorStart && position < journey.travelatorEnd,
    arrived: !segment,
  };
}

export const beforeJourney = createJourney(settings, "before");
export const onJourney = createJourney(settings, "on");
export const cycleDuration = beforeJourney.arrival + 1;
