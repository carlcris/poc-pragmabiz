import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { POST as acceptException } from "./[id]/receiving-exceptions/[exceptionId]/accept/route";
import { POST as acceptOverage } from "./[id]/receiving-overages/[itemId]/accept/route";

const mocks = vi.hoisted(() => ({
  access: vi.fn(),
  context: vi.fn(),
  header: vi.fn(),
  detail: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/lib/delivery-notes/permissions", () => ({
  requireDeliveryNoteReceivingAccess: mocks.access,
}));
vi.mock("./_lib", () => ({
  getAuthContext: mocks.context,
  fetchDeliveryNoteHeader: mocks.header,
  fetchDeliveryNote: mocks.detail,
  isReceivingBusinessUnit: (current: string, receiving: string) => current === receiving,
}));

const endpoints = [
  {
    name: "unexpected item",
    handler: acceptException,
    rpc: "accept_delivery_note_receiving_exception",
    identity: { p_exception_id: "exception" },
    knownMessage: "Only pending receiving exceptions can be reviewed",
    fallback: "Failed to accept receiving exception",
  },
  {
    name: "overage",
    handler: acceptOverage,
    rpc: "accept_delivery_note_receiving_overage",
    identity: { p_dn_item_id: "item" },
    knownMessage: "Only pending receiving overages can be reviewed",
    fallback: "Failed to accept receiving overage",
  },
] as const;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.access.mockResolvedValue(null);
  mocks.context.mockResolvedValue({
    companyId: "company",
    userId: "actor",
    currentBusinessUnitId: "receiving-unit",
    supabase: { rpc: mocks.rpc },
  });
  mocks.header.mockResolvedValue({ id: "dn", requesting_business_unit_id: "receiving-unit" });
  mocks.detail.mockResolvedValue({ id: "dn", status: "received" });
  mocks.rpc.mockResolvedValue({ data: null, error: null });
});

describe.each(endpoints)("accept $name receiving", (endpoint) => {
  const request = () =>
    endpoint.handler(
      new NextRequest("http://localhost/api/delivery-notes/dn/accept", {
        method: "POST",
        body: JSON.stringify({ notes: "Reviewed" }),
      }),
      { params: Promise.resolve({ id: "dn", exceptionId: "exception", itemId: "item" }) }
    );

  it.each([
    ["SA005", 400, "DELIVERY_NOTE_EXPIRATION_INVALID"],
    ["DN005", 409, "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT"],
    ["DN006", 400, "DELIVERY_NOTE_RECEIVING_LOCATION_INVALID"],
    ["42501", 403, "DELIVERY_NOTE_RECEIVING_FORBIDDEN"],
  ])(
    "preserves the safe %s business code without refetching a failed operation",
    async (code, status, publicCode) => {
      const logError = vi.spyOn(console, "error").mockImplementation(() => {});
      try {
        mocks.rpc.mockResolvedValue({
          data: null,
          error: { code, message: "private SQL details" },
        });
        const response = await request();
        expect(response.status).toBe(status);
        const body = await response.json();
        expect(body.code).toBe(publicCode);
        expect(JSON.stringify(body)).not.toContain("private SQL details");
        expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith(endpoint.rpc, {
          p_company_id: "company",
          p_business_unit_id: "receiving-unit",
          p_user_id: "actor",
          p_dn_id: "dn",
          ...endpoint.identity,
          p_notes: "Reviewed",
        });
        expect(mocks.detail).not.toHaveBeenCalled();
        expect(logError).toHaveBeenCalled();
      } finally {
        logError.mockRestore();
      }
    }
  );

  it("retains existing allowlisted business validation", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockResolvedValue({
        data: null,
        error: { code: "P0001", message: endpoint.knownMessage },
      });
      const response = await request();
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: endpoint.knownMessage });
    } finally {
      logError.mockRestore();
    }
  });

  it("keeps unexpected database errors server-only and generic", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockResolvedValue({
        data: null,
        error: { code: "XX000", message: "private SQL details" },
      });
      const response = await request();
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: endpoint.fallback });
      expect(mocks.detail).not.toHaveBeenCalled();
    } finally {
      logError.mockRestore();
    }
  });

  it("preserves the successful transactional operation and detail response", async () => {
    const response = await request();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ id: "dn", status: "received" });
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.detail).toHaveBeenCalledExactlyOnceWith(
      { rpc: mocks.rpc },
      "company",
      "dn",
      "receiving-unit"
    );
  });

  it("requires receiving edit access before posting", async () => {
    mocks.access.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
    const response = await request();
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("DELIVERY_NOTE_RECEIVING_FORBIDDEN");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("requires the receiving business unit", async () => {
    mocks.header.mockResolvedValue({ id: "dn", requesting_business_unit_id: "other-unit" });
    const response = await request();
    expect(response.status).toBe(403);
    expect((await response.json()).code).toBe("DELIVERY_NOTE_RECEIVING_FORBIDDEN");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("does not expose thrown internal details", async () => {
    const logError = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      mocks.rpc.mockRejectedValue(new Error("private connection details"));
      const response = await request();
      expect(response.status).toBe(500);
      expect(await response.json()).toEqual({ error: "Internal server error" });
    } finally {
      logError.mockRestore();
    }
  });
});

describe("multi-source unexpected receipt review", () => {
  const request = (body: unknown = { notes: "Reviewed" }) =>
    acceptException(
      new NextRequest("http://localhost/api/delivery-notes/dn/accept", {
        method: "POST",
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ id: "dn", exceptionId: "exception" }) }
    );
  it("keeps an ambiguous source batch recoverable without exposing SQL", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS" },
    });
    const response = await request();
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({ code: "DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS" });
    expect(mocks.detail).not.toHaveBeenCalled();
  });
  it("keeps unexpected P0001 failures generic and server-side", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "private SQL details" },
    });
    const response = await request();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Failed to accept receiving exception" });
  });
  it.each([{ notes: "x".repeat(4001) }, { notes: 12 }, { sourceWarehouseId: "unexpected" }])(
    "bounds review payloads before mutation",
    async (body) => {
      const response = await request(body);
      expect(response.status).toBe(400);
      expect(mocks.rpc).not.toHaveBeenCalled();
    }
  );
});
