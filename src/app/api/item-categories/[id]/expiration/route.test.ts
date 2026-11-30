import { beforeEach, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";
import { PATCH } from "./route";

const mocks = vi.hoisted(() => ({
  context: vi.fn(),
  permission: vi.fn(),
  from: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
  is: vi.fn(),
  select: vi.fn(),
  returns: vi.fn(),
  result: vi.fn(),
  activity: vi.fn(),
}));

vi.mock("@/lib/activity-logging/route-activity-logger", () => ({
  withActivityLogging: <T>(handler: T) => handler,
  setActivityContextIfAvailable: mocks.activity,
}));
vi.mock("@/lib/auth/requestContext", () => ({ requireRequestContext: mocks.context }));
vi.mock("@/lib/auth/checkPermission", () => ({ checkPermissionForUser: mocks.permission }));

const categoryId = "10000000-0000-4000-8000-000000000001";
const url = `http://localhost/api/item-categories/${categoryId}/expiration`;
const request = (body: unknown, id = categoryId) =>
  PATCH(new NextRequest(url, { method: "PATCH", body: JSON.stringify(body) }), {
    params: Promise.resolve({ id }),
  });

beforeEach(() => {
  vi.clearAllMocks();
  mocks.permission.mockResolvedValue(true);
  mocks.result.mockResolvedValue({
    data: {
      id: categoryId,
      code: "MOLD",
      name: "Molding",
      description: null,
      is_active: true,
      updated_at: "2026-11-28T03:15:00Z",
      updater: { first_name: "Juan", last_name: "Dela Cruz", username: "jdelacruz" },
      expiration_duration: 1,
      expiration_unit: "years",
    },
    error: null,
  });
  mocks.from.mockImplementation(() => {
    const query = {
      update: mocks.update,
      eq: mocks.eq,
      is: mocks.is,
      select: mocks.select,
      returns: mocks.returns,
      maybeSingle: mocks.result,
    };
    for (const method of [mocks.update, mocks.eq, mocks.is, mocks.select, mocks.returns]) {
      method.mockReturnValue(query);
    }
    return query;
  });
  mocks.context.mockResolvedValue({
    supabase: { from: mocks.from },
    userId: "actor",
    companyId: "company",
    currentBusinessUnitId: "unit",
  });
});

it("updates only expiration fields for the actor's live company category", async () => {
  const response = await request({ expirationDuration: 1, expirationUnit: "years" });
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    data: {
      id: categoryId,
      code: "MOLD",
      name: "Molding",
      description: null,
      isActive: true,
      updatedAt: "2026-11-28T03:15:00Z",
      updatedByName: "Juan Dela Cruz",
      expirationDuration: 1,
      expirationUnit: "years",
    },
  });
  expect(mocks.context).toHaveBeenCalledTimes(1);
  expect(mocks.permission).toHaveBeenCalledExactlyOnceWith(
    { id: "actor", companyId: "company", businessUnitId: "unit" },
    "item_categories",
    "edit"
  );
  expect(mocks.from).toHaveBeenCalledExactlyOnceWith("item_categories");
  expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
    expiration_duration: 1,
    expiration_unit: "years",
    updated_by: "actor",
  });
  expect(mocks.eq).toHaveBeenCalledWith("id", categoryId);
  expect(mocks.eq).toHaveBeenCalledWith("company_id", "company");
  expect(mocks.is).toHaveBeenCalledWith("deleted_at", null);
  expect(mocks.activity).toHaveBeenCalledWith({ entityLabel: "Molding" });
});

it("clears both settings together", async () => {
  mocks.result.mockResolvedValue({
    data: {
      id: categoryId,
      code: "MOLD",
      name: "Molding",
      description: null,
      is_active: true,
      updated_at: "2026-11-28T03:15:00Z",
      updater: { first_name: "Juan", last_name: "Dela Cruz", username: "jdelacruz" },
      expiration_duration: null,
      expiration_unit: null,
    },
    error: null,
  });
  const response = await request({ expirationDuration: null, expirationUnit: null });
  expect(response.status).toBe(200);
  expect(mocks.update).toHaveBeenCalledExactlyOnceWith({
    expiration_duration: null,
    expiration_unit: null,
    updated_by: "actor",
  });
  expect((await response.json()).data).toMatchObject({
    expirationDuration: null,
    expirationUnit: null,
  });
});

it.each([
  {},
  { expirationDuration: 1, expirationUnit: null },
  { expirationDuration: null, expirationUnit: "months" },
  { expirationDuration: 0, expirationUnit: "days" },
  { expirationDuration: 1.5, expirationUnit: "years" },
  { expirationDuration: 101, expirationUnit: "years" },
  { expirationDuration: 1201, expirationUnit: "months" },
  { expirationDuration: 36501, expirationUnit: "days" },
  { expirationDuration: 1, expirationUnit: "years", company_id: "another" },
])("rejects malformed or identity-bearing settings %j", async (body) => {
  const response = await request(body);
  expect(response.status).toBe(400);
  expect((await response.json()).code).toBe("CATEGORY_EXPIRATION_INVALID");
  expect(mocks.from).not.toHaveBeenCalled();
});

it("rejects invalid category identifiers before mutation", async () => {
  expect(
    (await request({ expirationDuration: null, expirationUnit: null }, "invalid")).status
  ).toBe(400);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("rejects an oversized body even without Content-Length", async () => {
  const response = await PATCH(
    new NextRequest(url, { method: "PATCH", body: JSON.stringify({ extra: "a".repeat(1024) }) }),
    { params: Promise.resolve({ id: categoryId }) }
  );
  expect(response.status).toBe(400);
  expect(mocks.from).not.toHaveBeenCalled();
});

it("returns a safe invalid-input error for malformed JSON", async () => {
  const response = await PATCH(new NextRequest(url, { method: "PATCH", body: "{" }), {
    params: Promise.resolve({ id: categoryId }),
  });
  expect(response.status).toBe(400);
  expect((await response.json()).code).toBe("CATEGORY_EXPIRATION_INVALID");
  expect(mocks.from).not.toHaveBeenCalled();
});

it("requires category edit permission rather than lookup access", async () => {
  mocks.permission.mockResolvedValue(false);
  const response = await request({ expirationDuration: 1, expirationUnit: "years" });
  expect(response.status).toBe(403);
  expect((await response.json()).code).toBe("CATEGORY_EXPIRATION_FORBIDDEN");
  expect(mocks.from).not.toHaveBeenCalled();
});

it("returns a stable authentication code", async () => {
  mocks.context.mockResolvedValue(NextResponse.json({ error: "Unauthorized" }, { status: 401 }));
  const response = await request({ expirationDuration: null, expirationUnit: null });
  expect(response.status).toBe(401);
  expect((await response.json()).code).toBe("CATEGORY_EXPIRATION_UNAUTHORIZED");
  expect(mocks.permission).not.toHaveBeenCalled();
  expect(mocks.from).not.toHaveBeenCalled();
});

it("reports an unavailable, deleted, or other-company category without disclosing it", async () => {
  mocks.result.mockResolvedValue({ data: null, error: null });
  const response = await request({ expirationDuration: null, expirationUnit: null });
  expect(response.status).toBe(404);
  expect((await response.json()).code).toBe("CATEGORY_EXPIRATION_NOT_FOUND");
});

it.each([
  ["23514", 400, "CATEGORY_EXPIRATION_INVALID"],
  ["42501", 403, "CATEGORY_EXPIRATION_FORBIDDEN"],
  ["XX000", 500, "CATEGORY_EXPIRATION_FAILED"],
])("maps database failure %s safely", async (code, status, publicCode) => {
  const logError = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    mocks.result.mockResolvedValue({ data: null, error: { code, message: "private SQL details" } });
    const response = await request({ expirationDuration: 1, expirationUnit: "years" });
    expect(response.status).toBe(status);
    const body = await response.json();
    expect(body.code).toBe(publicCode);
    expect(JSON.stringify(body)).not.toContain("private SQL details");
    expect(logError).toHaveBeenCalled();
  } finally {
    logError.mockRestore();
  }
});
