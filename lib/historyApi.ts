// The logic behind /api/history. The route file only passes in the request details.

import { clearScans, deleteScan, isClientId, listScans, scanStats } from "./history";
import type { Sql } from "./history";

const NO_STORE = { "Cache-Control": "no-store" };

function reply(body: unknown, status = 200) {
  return Response.json(body, { status, headers: NO_STORE });
}

export async function handleList(clientId: string | null, sql: Sql | null): Promise<Response> {
  if (!sql) return reply({ enabled: false, scans: [], stats: null });
  if (!isClientId(clientId)) return reply({ error: "Missing or invalid client id." }, 400);
  try {
    const [scans, stats] = await Promise.all([listScans(sql, clientId), scanStats(sql, clientId)]);
    return reply({ enabled: true, scans, stats: stats.total > 0 ? stats : null });
  } catch (err) {
    console.error("History list failed", err);
    return reply({ error: "Could not load your history." }, 500);
  }
}

// With an id it deletes one scan, without an id it deletes all of this person's scans.
export async function handleDelete(clientId: string | null, id: string | null, sql: Sql | null): Promise<Response> {
  if (!sql) return reply({ enabled: false, deleted: 0 });
  if (!isClientId(clientId)) return reply({ error: "Missing or invalid client id." }, 400);
  try {
    if (id !== null) {
      const ok = await deleteScan(sql, clientId, id);
      if (!ok) return reply({ error: "Scan not found." }, 404);
      return reply({ enabled: true, deleted: 1 });
    }
    return reply({ enabled: true, deleted: await clearScans(sql, clientId) });
  } catch (err) {
    console.error("History delete failed", err);
    return reply({ error: "Could not delete your history." }, 500);
  }
}