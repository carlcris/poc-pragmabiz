import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "./route";

const mocks = vi.hoisted(() => ({
  permission: vi.fn(),
  auth: vi.fn(),
  header: vi.fn(),
  create: vi.fn(),
  detail: vi.fn(),
  notify: vi.fn(),
}));
vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: (handler: unknown) => handler,
}));
vi.mock("@/lib/auth", () => ({ requirePermission: mocks.permission }));
vi.mock("../delivery-notes/_lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../delivery-notes/_lib")>()),
  fetchDeliveryNoteHeader: mocks.header,
}));
vi.mock("./_lib", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./_lib")>()),
  getPickListAuthContext: mocks.auth,
  createPickListForDn: mocks.create,
  fetchPickList: mocks.detail,
}));
vi.mock("@/app/api/_lib/workflow-notifications", () => ({ notifyBusinessUnits: mocks.notify }));

const id = "11111111-1111-4111-8111-111111111111";
const picker = "22222222-2222-4222-8222-222222222222";
const first = {
  warehouseId: "33333333-3333-4333-8333-333333333333",
  locationId: "44444444-4444-4444-8444-444444444444",
};
const second = {
  warehouseId: "55555555-5555-4555-8555-555555555555",
  locationId: "66666666-6666-4666-8666-666666666666",
};
const post = (patch: Record<string, unknown> = {}) =>
  POST(
    new NextRequest("http://localhost/api/pick-lists", {
      method: "POST",
      body: JSON.stringify({ dnId: id, pickerUserIds: [picker], ...patch }),
    })
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(null);
  mocks.auth.mockResolvedValue({
    supabase: {},
    companyId: "company",
    userId: "actor",
    currentBusinessUnitId: "bu",
  });
  mocks.header.mockResolvedValue({
    id,
    dn_no: "DN-COMBINED",
    status: "confirmed",
    fulfilling_warehouse_id: null,
    requesting_business_unit_id: "receiving",
  });
  mocks.create.mockResolvedValue({ pickListId: "list", pickListNo: "PL-COMBINED" });
  mocks.detail.mockResolvedValue({ id: "list", dn_id: id });
  mocks.notify.mockResolvedValue(undefined);
});

describe("combined pick-list creation", () => {
  it("sends independent warehouse scopes to one transactional pick operation", async () => {
    const response = await post({ locationScopes: [first, second] });
    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledOnce();
    expect(mocks.create).toHaveBeenCalledWith(
      expect.objectContaining({
        dnId: id,
        pickerUserIds: [picker],
        locationScopes: [first, second],
        batchAllocationMode: "split",
      })
    );
    expect(await response.json()).toEqual({ id: "list", dn_id: id });
  });
  it("keeps blank scopes eligible for both warehouse sources", async () => {
    const response = await post({ locationScopes: [] });
    expect(response.status).toBe(201);
    expect(mocks.create).toHaveBeenCalledWith(expect.objectContaining({ locationScopes: [] }));
  });
  it.each([
    { locationScopes: [first, first] },
    { locationScopes: [{ ...first, locationId: "invalid" }] },
    { locationScopes: Array.from({ length: 101 }, () => first) },
  ])("rejects malformed or duplicated source scopes before any mutation: %j", async (patch) => {
    const response = await post(patch);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ code: "PICK_ALLOCATION_SCOPE_INVALID" });
    expect(mocks.create).not.toHaveBeenCalled();
  });
  it("rejects the removed singular-scope payload rather than silently ignoring it", async () => {
    const response = await post({ locationScopeId: first.locationId });
    expect(response.status).toBe(400);
    expect(mocks.create).not.toHaveBeenCalled();
  });
});
