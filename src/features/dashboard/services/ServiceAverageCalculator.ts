export interface UpdateServiceAverageInput {
  currentAvg: number;
  currentServedCount: number;
  calledAt: Date;
  finishedAt: Date;
}

export interface UpdateServiceAverageResult {
  avgServiceMinutes: number;
  servedCount: number;
  updated: boolean;
}

const MIN_VALID_SERVICE_MINUTES = 2;
const MAX_VALID_SERVICE_MINUTES = 120;

/**
 * Update the barber's running service-time average if the elapsed duration
 * falls within the 2..120 minute sanity window.
 */
export function computeUpdatedServiceAverage({
  currentAvg,
  currentServedCount,
  calledAt,
  finishedAt,
}: UpdateServiceAverageInput): UpdateServiceAverageResult {
  const elapsedMinutes =
    (finishedAt.getTime() - calledAt.getTime()) / 60_000;

  if (
    elapsedMinutes < MIN_VALID_SERVICE_MINUTES ||
    elapsedMinutes > MAX_VALID_SERVICE_MINUTES
  ) {
    return {
      avgServiceMinutes: currentAvg,
      servedCount: currentServedCount,
      updated: false,
    };
  }

  const nextServedCount = currentServedCount + 1;
  const nextAvg =
    (currentAvg * currentServedCount + elapsedMinutes) / nextServedCount;

  return {
    avgServiceMinutes: nextAvg,
    servedCount: nextServedCount,
    updated: true,
  };
}
