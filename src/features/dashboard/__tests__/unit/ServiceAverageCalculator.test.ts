import { describe, expect, it } from "vitest";
import { computeUpdatedServiceAverage } from "@/features/dashboard/services/ServiceAverageCalculator";

describe("computeUpdatedServiceAverage", () => {
  it("updates running average and servedCount for valid 2..120 minute durations", () => {
    const calledAt = new Date("2026-12-07T10:00:00.000Z");
    const finishedAt = new Date("2026-12-07T10:15:00.000Z"); // 15 min

    const first = computeUpdatedServiceAverage({
      currentAvg: 20,
      currentServedCount: 0,
      calledAt,
      finishedAt,
    });
    expect(first).toEqual({
      avgServiceMinutes: 15,
      servedCount: 1,
      updated: true,
    });

    const second = computeUpdatedServiceAverage({
      currentAvg: 15,
      currentServedCount: 1,
      calledAt,
      finishedAt: new Date("2026-12-07T10:25:00.000Z"), // 25 min
    });
    expect(second).toEqual({
      avgServiceMinutes: 20,
      servedCount: 2,
      updated: true,
    });
  });

  it("ignores outlier durations below 2 minutes or above 120 minutes", () => {
    const calledAt = new Date("2026-12-07T10:00:00.000Z");

    const tooShort = computeUpdatedServiceAverage({
      currentAvg: 18,
      currentServedCount: 3,
      calledAt,
      finishedAt: new Date("2026-12-07T10:01:30.000Z"), // 1.5 min
    });
    expect(tooShort).toEqual({
      avgServiceMinutes: 18,
      servedCount: 3,
      updated: false,
    });

    const tooLong = computeUpdatedServiceAverage({
      currentAvg: 18,
      currentServedCount: 3,
      calledAt,
      finishedAt: new Date("2026-12-07T12:05:00.000Z"), // 125 min
    });
    expect(tooLong).toEqual({
      avgServiceMinutes: 18,
      servedCount: 3,
      updated: false,
    });
  });

  it("accepts exact 2-minute and 120-minute boundary durations", () => {
    const calledAt = new Date("2026-12-07T10:00:00.000Z");

    expect(
      computeUpdatedServiceAverage({
        currentAvg: 20,
        currentServedCount: 0,
        calledAt,
        finishedAt: new Date("2026-12-07T10:02:00.000Z"),
      }).updated,
    ).toBe(true);

    expect(
      computeUpdatedServiceAverage({
        currentAvg: 20,
        currentServedCount: 0,
        calledAt,
        finishedAt: new Date("2026-12-07T12:00:00.000Z"),
      }).updated,
    ).toBe(true);
  });
});
