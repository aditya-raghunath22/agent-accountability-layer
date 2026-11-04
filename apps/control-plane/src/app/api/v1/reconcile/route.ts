import { authenticateCollector, jsonError } from "@/lib/collector-auth";
import { requestReconcile } from "@/lib/reconcile/persist";

export const maxDuration = 60;

/** Rebuild workflow runs, mandate checks and exceptions for the collector's tenant; waits for completion. */
export async function POST(req: Request) {
  const principal = await authenticateCollector(req);
  if (!principal) return jsonError(401, "invalid_collector_token");
  const summary = await requestReconcile(principal.tenantId);
  return Response.json(summary);
}
