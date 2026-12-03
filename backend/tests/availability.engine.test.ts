import { describe, expect, it } from "vitest";
import { computeSlots, subtract, workingWindows, type AvailabilityInput } from "../src/services/availability/engine.js";
import { utcToZoned, zonedToUtc } from "../src/utils/time.js";

const MSK = "Europe/Moscow";
const DAY = "2026-12-03"; // Thursday
const NOW = new Date("2026-12-02T09:00:00Z"); // day before

const base = (over: Partial<AvailabilityInput> = {}): AvailabilityInput => ({
  day: DAY,
  timeZone: MSK,
  branchHours: { isWorking: true, startMinute: 9 * 60, endMinute: 18 * 60 },
  specialistHours: null,
  exceptions: [],
  busy: [],
  durationMinutes: 60,
  bufferMinutes: 0,
  stepMinutes: 30,
  minLeadMinutes: 0,
  bookingHorizonDays: 60,
  now: NOW,
  ...over,
});

const times = (input: AvailabilityInput) => computeSlots(input).map((s) => s.time);
const at = (hhmm: string, day = DAY) => {
  const [h = 0, m = 0] = hhmm.split(":").map(Number);
  return zonedToUtc(day, h * 60 + m, MSK);
};

describe("time utils", () => {
  it("converts branch-local time to UTC and back (Moscow is UTC+3)", () => {
    const utc = zonedToUtc(DAY, 10 * 60 + 30, MSK);
    expect(utc.toISOString()).toBe("2026-12-03T07:30:00.000Z");
    expect(utcToZoned(utc, MSK)).toEqual({ day: DAY, minute: 630 });
  });

  it("handles DST days (New York, 2026-03-08 spring forward)", () => {
    expect(zonedToUtc("2026-03-08", 60, "America/New_York").toISOString()).toBe("2026-03-08T06:00:00.000Z"); // EST
    expect(zonedToUtc("2026-03-08", 600, "America/New_York").toISOString()).toBe("2026-03-08T14:00:00.000Z"); // EDT
  });
});

describe("interval math", () => {
  it("subtracts a range from the middle", () => {
    expect(subtract([{ start: 0, end: 100 }], { start: 40, end: 60 })).toEqual([
      { start: 0, end: 40 },
      { start: 60, end: 100 },
    ]);
  });
});

describe("availability engine", () => {
  it("generates step-aligned slots that fully fit inside working hours", () => {
    const t = times(base());
    expect(t[0]).toBe("09:00");
    expect(t.at(-1)).toBe("17:00"); // 17:00–18:00 is the last full hour
    expect(t).toHaveLength(17);
  });

  it("returns nothing when the branch is closed", () => {
    expect(times(base({ branchHours: null }))).toEqual([]);
    expect(times(base({ branchHours: { isWorking: false, startMinute: 0, endMinute: 1 } }))).toEqual([]);
  });

  it("intersects specialist hours with branch hours", () => {
    const t = times(base({ specialistHours: { isWorking: true, startMinute: 12 * 60, endMinute: 20 * 60 } }));
    expect(t[0]).toBe("12:00");
    expect(t.at(-1)).toBe("17:00");
  });

  it("a specialist day off removes the day", () => {
    expect(times(base({ exceptions: [{ scope: "SPECIALIST", type: "DAY_OFF", startMinute: null, endMinute: null }] }))).toEqual([]);
  });

  it("breaks remove overlapping slots", () => {
    const t = times(base({ exceptions: [{ scope: "SPECIALIST", type: "BREAK", startMinute: 13 * 60, endMinute: 14 * 60 }] }));
    expect(t).toContain("12:00"); // 12:00–13:00 ends exactly at the break
    expect(t).not.toContain("12:30");
    expect(t).not.toContain("13:00");
    expect(t).toContain("14:00");
  });

  it("special hours replace regular hours", () => {
    const t = times(base({ exceptions: [{ scope: "BRANCH", type: "SPECIAL_HOURS", startMinute: 10 * 60, endMinute: 13 * 60 }] }));
    expect(t).toEqual(["10:00", "10:30", "11:00", "11:30", "12:00"]);
  });

  it("existing appointments block overlapping slots but allow back-to-back", () => {
    const t = times(base({ busy: [{ startAt: at("10:00"), endAt: at("11:00") }] }));
    expect(t).toContain("09:00"); // ends 10:00
    expect(t).not.toContain("09:30");
    expect(t).not.toContain("10:30");
    expect(t).toContain("11:00");
  });

  it("buffer pads existing appointments on both sides", () => {
    const t = times(base({ bufferMinutes: 15, busy: [{ startAt: at("10:00"), endAt: at("11:00") }] }));
    expect(t).not.toContain("09:00"); // would end 10:00, inside 09:45 buffer
    expect(t).not.toContain("11:00"); // starts inside 11:15 buffer
    expect(t).toContain("11:30");
  });

  it("respects minimum lead time and never offers past slots", () => {
    const now = at("12:10");
    const t = times(base({ now, minLeadMinutes: 60 }));
    expect(t[0]).toBe("13:30");
  });

  it("returns nothing outside the booking horizon or in the past", () => {
    expect(times(base({ bookingHorizonDays: 0 }))).toEqual([]);
    expect(times(base({ now: new Date("2026-12-05T09:00:00Z") }))).toEqual([]);
  });

  it("workingWindows: no personal hours → follows branch hours", () => {
    expect(workingWindows({ branchHours: { isWorking: true, startMinute: 600, endMinute: 900 }, specialistHours: null, exceptions: [] })).toEqual([
      { start: 600, end: 900 },
    ]);
  });
});
