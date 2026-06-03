import {
  enqueueOrder,
  getPendingOrders,
  listOrders,
  resolveOrder,
} from "@/lib/store";
import type { OrderCommand, PositionType } from "@/lib/types";

export const dynamic = "force-dynamic";

// Hard safety cap. Reject anything bigger regardless of UI input.
const MAX_VOLUME = 1.0;

// POST /api/orders
//   - from the dashboard: { side, volume, symbol?, stopLoss?, takeProfit? }
//     -> enqueues a new pending order.
//   - from the EA (acknowledgement): { id, status, ticket?, error? }
//     -> resolves an existing order.
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return Response.json({ ok: false, error: "Invalid body" }, { status: 400 });
  }
  const o = body as Record<string, unknown>;

  // EA acknowledgement path
  if (typeof o.id === "string" && typeof o.status === "string") {
    const status = o.status as OrderCommand["status"];
    if (status !== "filled" && status !== "rejected") {
      return Response.json(
        { ok: false, error: "ack status must be filled|rejected" },
        { status: 400 },
      );
    }
    const resolved = resolveOrder(o.id, {
      status,
      ticket: typeof o.ticket === "number" ? o.ticket : undefined,
      error: typeof o.error === "string" ? o.error : undefined,
    });
    if (!resolved) {
      return Response.json(
        { ok: false, error: "Unknown order id" },
        { status: 404 },
      );
    }
    return Response.json({ ok: true, order: resolved });
  }

  // Dashboard close path: { action: "close", ticket, symbol?, side?, volume? }
  if (o.action === "close") {
    const ticket = Number(o.ticket);
    if (!Number.isInteger(ticket) || ticket <= 0) {
      return Response.json(
        { ok: false, error: "close requires a valid ticket" },
        { status: 400 },
      );
    }
    const cmd: OrderCommand = {
      id: crypto.randomUUID(),
      action: "close",
      symbol: typeof o.symbol === "string" ? o.symbol : "XAUUSD",
      side: o.side === "sell" ? "sell" : "buy",
      volume: Number.isFinite(Number(o.volume)) ? Number(o.volume) : 0,
      stopLoss: 0,
      takeProfit: 0,
      ticket,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
    enqueueOrder(cmd);
    return Response.json({ ok: true, order: cmd });
  }

  // Dashboard open path: { side, volume, symbol?, stopLoss?, takeProfit? }
  const side = o.side;
  if (side !== "buy" && side !== "sell") {
    return Response.json(
      { ok: false, error: "side must be buy|sell" },
      { status: 400 },
    );
  }
  const volume = Number(o.volume);
  if (!Number.isFinite(volume) || volume <= 0) {
    return Response.json(
      { ok: false, error: "volume must be a positive number" },
      { status: 400 },
    );
  }
  if (volume > MAX_VOLUME) {
    return Response.json(
      { ok: false, error: `volume exceeds safety cap of ${MAX_VOLUME} lots` },
      { status: 400 },
    );
  }

  const cmd: OrderCommand = {
    id: crypto.randomUUID(),
    action: "open",
    symbol: typeof o.symbol === "string" ? o.symbol : "XAUUSD",
    side: side as PositionType,
    volume,
    stopLoss: Number.isFinite(Number(o.stopLoss)) ? Number(o.stopLoss) : 0,
    takeProfit: Number.isFinite(Number(o.takeProfit)) ? Number(o.takeProfit) : 0,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  enqueueOrder(cmd);
  return Response.json({ ok: true, order: cmd });
}

// GET /api/orders
//   - default: returns recent orders (for the dashboard to show status).
//   - ?pending=1: returns only pending orders (for the EA to poll & execute).
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url);
  if (url.searchParams.get("pending") === "1") {
    return Response.json({ orders: getPendingOrders() });
  }
  return Response.json({ orders: listOrders() });
}
