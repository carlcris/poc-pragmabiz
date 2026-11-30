import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { PATCH } from "./route";

const mocks = vi.hoisted(() => ({
  permission: vi.fn(),
  operation: vi.fn(),
  context: vi.fn(),
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  is: vi.fn(),
  single: vi.fn(),
  rpc: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/lib/load-lists/permissions", () => ({
  LOAD_LIST_MARK_ARRIVED_CAPABILITY: "load_lists.operation.mark_arrived.edit",
  LOAD_LIST_MARK_IN_TRANSIT_CAPABILITY: "load_lists.operation.mark_in_transit.edit",
  requireLoadListOperation: mocks.operation,
}));

const request = () =>
  PATCH(
    new NextRequest("http://localhost/api/load-lists/load-list/status", {
      method: "PATCH",
      body: JSON.stringify({ status: "arrived" }),
    }),
    { params: Promise.resolve({ id: "load-list" }) }
  );

beforeEach(() => {
  vi.clearAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-11-30T18:15:00.000Z"));
  mocks.permission.mockResolvedValue(null);
  mocks.operation.mockResolvedValue(null);
  mocks.context.mockResolvedValue({
    companyId: "company",
    userId: "actor",
    currentBusinessUnitId: "destination-unit",
    supabase: { from: mocks.from, rpc: mocks.rpc },
  });
  mocks.single.mockResolvedValue({
    data: {
      id: "load-list",
      ll_number: "LL-00001",
      business_unit_id: "source-unit",
      destination_business_unit_id: "destination-unit",
      status: "in_transit",
      created_by: "creator",
      liner_name: null,
      estimated_arrival_date: "2026-12-01",
    },
    error: null,
  });
  mocks.rpc.mockResolvedValue({ data: "GRN-00001", error: null });
  mocks.notify.mockResolvedValue({ error: null });
  mocks.from.mockImplementation((table: string) => {
    if (table === "notifications") return { insert: mocks.notify };
    if (table !== "load_lists") throw new Error(`Unexpected table read: ${table}`);
    const query = {
      select: mocks.select,
      eq: mocks.eq,
      is: mocks.is,
      single: mocks.single,
    };
    for (const method of [mocks.select, mocks.eq, mocks.is]) method.mockReturnValue(query);
    return query;
  });
});

afterEach(() => vi.useRealTimers());

it.each(["2026-11-30T18:15:00.000Z", "2026-12-01T00:15:00.000Z"])(
  "leaves arrival-date calculation to the atomic RPC at %s",
  async (instant) => {
    vi.setSystemTime(new Date(instant));
    expect(
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date())
    ).toBe("2026-12-01");

    const response = await request();

    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledExactlyOnceWith("mark_load_list_arrived", {
      p_company_id: "company",
      p_business_unit_id: "destination-unit",
      p_user_id: "actor",
      p_load_list_id: "load-list",
    });
    expect(mocks.context).toHaveBeenCalledOnce();
    expect(mocks.permission).toHaveBeenCalledWith("load_lists", "view");
    expect(mocks.operation).toHaveBeenCalledExactlyOnceWith(
      "load_lists.operation.mark_arrived.edit"
    );
    expect(mocks.eq).toHaveBeenCalledWith("id", "load-list");
    expect(mocks.eq).toHaveBeenCalledWith("company_id", "company");
    expect(mocks.is).toHaveBeenCalledWith("deleted_at", null);
    expect(mocks.from.mock.calls.map(([table]) => table)).toEqual(["load_lists", "notifications"]);
    expect(await response.json()).toEqual({
      id: "load-list",
      llNumber: "LL-00001",
      status: "arrived",
      message: "Status updated successfully. GRN GRN-00001 created.",
      grnNumber: "GRN-00001",
    });
    expect(mocks.notify).toHaveBeenCalledExactlyOnceWith({
      company_id: "company",
      user_id: "creator",
      title: "Shipments arrived",
      message: "Load list LL-00001 has arrived.",
      type: "load_list_status",
      metadata: {
        load_list_id: "load-list",
        ll_number: "LL-00001",
        status: "arrived",
      },
    });
  }
);

it("preserves the success response when the RPC returns no GRN number", async () => {
  mocks.rpc.mockResolvedValue({ data: null, error: null });
  const response = await request();
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    id: "load-list",
    llNumber: "LL-00001",
    status: "arrived",
    message: "Status updated successfully",
  });
});

it("does not call the transaction without load-list view access", async () => {
  mocks.permission.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
  expect((await request()).status).toBe(403);
  expect(mocks.context).not.toHaveBeenCalled();
  expect(mocks.rpc).not.toHaveBeenCalled();
});

it("does not call the transaction without mark-arrived permission", async () => {
  mocks.operation.mockResolvedValue(NextResponse.json({ error: "Forbidden" }, { status: 403 }));
  expect((await request()).status).toBe(403);
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.notify).not.toHaveBeenCalled();
});

it.each([
  ["source-unit", 403],
  ["unrelated-unit", 404],
])("preserves destination scope for %s", async (businessUnitId, status) => {
  mocks.context.mockResolvedValue({
    companyId: "company",
    userId: "actor",
    currentBusinessUnitId: businessUnitId,
    supabase: { from: mocks.from, rpc: mocks.rpc },
  });
  expect((await request()).status).toBe(status);
  expect(mocks.rpc).not.toHaveBeenCalled();
  expect(mocks.notify).not.toHaveBeenCalled();
});

it("keeps returned database errors generic without changing the existing response status", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "XX000", message: "private database implementation details" },
    });
    const response = await request();
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Failed to mark load list arrived" });
    expect(mocks.notify).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalled();
  } finally {
    logError.mockRestore();
  }
});

it("keeps thrown internal errors server-only", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.rpc.mockRejectedValue(new Error("private connection details"));
    const response = await request();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Internal server error" });
    expect(mocks.notify).not.toHaveBeenCalled();
    expect(logError).toHaveBeenCalled();
  } finally {
    logError.mockRestore();
  }
});

it("keeps a committed arrival successful when its notification cannot be saved", async () => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.notify.mockResolvedValue({ error: { message: "private notification details" } });
    const response = await request();
    expect(response.status).toBe(200);
    expect((await response.json()).grnNumber).toBe("GRN-00001");
    expect(mocks.rpc).toHaveBeenCalledOnce();
    expect(logError).toHaveBeenCalled();
  } finally {
    logError.mockRestore();
  }
});
