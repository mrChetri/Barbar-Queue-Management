export interface ExpectedServiceMinutesInput {
  defaultServiceMinutes: number;
  avgServiceMinutes: number;
  servedCount: number;
}

export interface CalculateTicketWaitInput {
  waitingAhead: number;
  expectedServiceMinutes: number;
  servingCalledAt: Date | null;
  now?: Date;
}

export interface EstimateQueueWaitInput {
  defaultServiceMinutes: number;
  avgServiceMinutes: number;
  servedCount: number;
  waitingAhead: number;
  servingCalledAt: Date | null;
  now?: Date;
}

/**
 * Blend the barber's default service duration with their learned average
 * across the first 3 completed services.
 */
export function getExpectedServiceMinutes({
  defaultServiceMinutes,
  avgServiceMinutes,
  servedCount,
}: ExpectedServiceMinutesInput): number {
  if (servedCount <= 0) {
    return defaultServiceMinutes;
  }

  if (servedCount < 3) {
    return (
      ((3 - servedCount) * defaultServiceMinutes +
        servedCount * avgServiceMinutes) /
      3
    );
  }

  return avgServiceMinutes;
}

/**
 * Compute raw estimated wait minutes for a customer with `waitingAhead`
 * people in front of them, accounting for elapsed chair time of the
 * currently SERVING customer.
 */
export function calculateTicketWaitMinutes({
  waitingAhead,
  expectedServiceMinutes,
  servingCalledAt,
  now = new Date(),
}: CalculateTicketWaitInput): number {
  let remainingServingMinutes = 0;

  if (servingCalledAt) {
    const elapsedMinutes = Math.max(
      0,
      (now.getTime() - servingCalledAt.getTime()) / 60_000,
    );
    remainingServingMinutes = Math.max(
      0,
      expectedServiceMinutes - elapsedMinutes,
    );
  }

  return Math.max(
    0,
    remainingServingMinutes + waitingAhead * expectedServiceMinutes,
  );
}

/** Round positive wait estimates to the nearest 5 minutes; clamp <= 0 to 0. */
export function roundWaitMinutes(minutes: number): number {
  if (minutes <= 0) {
    return 0;
  }

  return Math.round(minutes / 5) * 5;
}

/** Format rounded wait minutes into a customer-facing label. */
export function formatWaitLabel(roundedMinutes: number): string {
  if (roundedMinutes <= 0) {
    return "You're next";
  }

  return `about ${roundedMinutes} minutes`;
}

/** Compute rounded wait minutes and label for a queue's current state. */
export function estimateQueueWait(input: EstimateQueueWaitInput): {
  estimatedWaitMinutes: number;
  estimatedWaitLabel: string;
} {
  const expectedServiceMinutes = getExpectedServiceMinutes({
    defaultServiceMinutes: input.defaultServiceMinutes,
    avgServiceMinutes: input.avgServiceMinutes,
    servedCount: input.servedCount,
  });

  const rawWait = calculateTicketWaitMinutes({
    waitingAhead: input.waitingAhead,
    expectedServiceMinutes,
    servingCalledAt: input.servingCalledAt,
    now: input.now,
  });
  const estimatedWaitMinutes = roundWaitMinutes(rawWait);

  return {
    estimatedWaitMinutes,
    estimatedWaitLabel: formatWaitLabel(estimatedWaitMinutes),
  };
}
