import { describe, expect, it } from "vitest";
import {
  calculateTicketWaitMinutes,
  formatWaitLabel,
  getExpectedServiceMinutes,
  roundWaitMinutes,
} from "@/features/queue/services/WaitTimeEstimator";
import { joinQueueSchema } from "@/features/queue/schemas/QueueSchemas";

describe("getExpectedServiceMinutes", () => {
  it("uses defaultServiceMinutes when servedCount is 0", () => {
    expect(
      getExpectedServiceMinutes({
        defaultServiceMinutes: 20,
        avgServiceMinutes: 12,
        servedCount: 0,
      }),
    ).toBe(20);
  });

  it("blends default and learned average for 1 and 2 served customers", () => {
    expect(
      getExpectedServiceMinutes({
        defaultServiceMinutes: 20,
        avgServiceMinutes: 11,
        servedCount: 1,
      }),
    ).toBeCloseTo(17, 5);

    expect(
      getExpectedServiceMinutes({
        defaultServiceMinutes: 20,
        avgServiceMinutes: 11,
        servedCount: 2,
      }),
    ).toBeCloseTo(14, 5);
  });

  it("uses learned avgServiceMinutes directly once servedCount is 3 or more", () => {
    expect(
      getExpectedServiceMinutes({
        defaultServiceMinutes: 20,
        avgServiceMinutes: 18,
        servedCount: 3,
      }),
    ).toBe(18);
  });
});

describe("calculateTicketWaitMinutes", () => {
  it("returns 0 when chair is empty and nobody is waiting ahead", () => {
    const now = new Date("2026-12-07T10:00:00.000Z");

    expect(
      calculateTicketWaitMinutes({
        waitingAhead: 0,
        expectedServiceMinutes: 20,
        servingCalledAt: null,
        now,
      }),
    ).toBe(0);
  });

  it("includes remaining chair time for the currently SERVING customer", () => {
    const now = new Date("2026-12-07T10:08:00.000Z");
    const servingCalledAt = new Date("2026-12-07T10:00:00.000Z");

    // 18 - 8 = 10 min remaining in chair + 2 * 18 = 46 min
    expect(
      calculateTicketWaitMinutes({
        waitingAhead: 2,
        expectedServiceMinutes: 18,
        servingCalledAt,
        now,
      }),
    ).toBe(46);
  });

  it("never lets remaining chair time go negative when a haircut runs over", () => {
    const now = new Date("2026-12-07T10:35:00.000Z");
    const servingCalledAt = new Date("2026-12-07T10:00:00.000Z");

    expect(
      calculateTicketWaitMinutes({
        waitingAhead: 1,
        expectedServiceMinutes: 20,
        servingCalledAt,
        now,
      }),
    ).toBe(20);
  });
});

describe("roundWaitMinutes & formatWaitLabel", () => {
  it("rounds positive wait estimates to the nearest 5 minutes", () => {
    expect(roundWaitMinutes(46)).toBe(45);
    expect(roundWaitMinutes(38)).toBe(40);
    expect(roundWaitMinutes(0)).toBe(0);
    expect(roundWaitMinutes(-5)).toBe(0);
  });

  it("formats 0 as You're next and positive values as about X minutes", () => {
    expect(formatWaitLabel(0)).toBe("You're next");
    expect(formatWaitLabel(25)).toBe("about 25 minutes");
  });
});

describe("joinQueueSchema", () => {
  it("trims valid names between 1 and 40 characters", () => {
    const result = joinQueueSchema.safeParse({
      joinSlug: "imran-abc",
      name: "  Ravi Kumar  ",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.name).toBe("Ravi Kumar");
    }
  });

  it("rejects whitespace-only and over-40-char names", () => {
    expect(
      joinQueueSchema.safeParse({ joinSlug: "imran-abc", name: "   " }).success,
    ).toBe(false);
    expect(
      joinQueueSchema.safeParse({
        joinSlug: "imran-abc",
        name: "A".repeat(41),
      }).success,
    ).toBe(false);
  });
});
