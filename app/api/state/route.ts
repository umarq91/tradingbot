import { generateMockState } from "@/lib/mock";
import { getState, saveState } from "@/lib/store";
import type { DashboardResponse, DashboardState } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!isDashboardState(body)) {
    return Response.json(
      { ok: false, error: "Invalid DashboardState shape" },
      { status: 400 },
    );
  }

  saveState(body);
  return Response.json({ ok: true });
}

export async function GET(): Promise<Response> {
  const entry = getState();
  if (entry) {
    const payload: DashboardResponse = {
      state: entry.state,
      meta: {
        isMock: false,
        lastUpdated: new Date(entry.receivedAt).toISOString(),
      },
    };
    return Response.json(payload);
  }

  const payload: DashboardResponse = {
    state: generateMockState(),
    meta: { isMock: true, lastUpdated: new Date().toISOString() },
  };
  return Response.json(payload);
}

function isDashboardState(v: unknown): v is DashboardState {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return (
    typeof o.timestamp === "string" &&
    typeof o.account === "object" &&
    Array.isArray(o.positions) &&
    Array.isArray(o.history) &&
    typeof o.bot === "object"
  );
}
