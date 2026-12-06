import { JoinQueueView } from "@/features/queue/components/JoinQueueView";
import { getPublicQueueSummary } from "@/features/queue/services/QueueService";

export const dynamic = "force-dynamic";

export default async function JoinQueuePage({
  params,
  searchParams,
}: {
  params: Promise<{ joinSlug: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ joinSlug }, query] = await Promise.all([params, searchParams]);
  const summary = await getPublicQueueSummary(joinSlug);

  return (
    <JoinQueueView summary={summary} isNewPerson={query.new === "1"} />
  );
}
