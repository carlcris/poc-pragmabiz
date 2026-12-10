import { renderToStaticMarkup } from "react-dom/server";
import { Children, type ComponentProps, type MouseEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { translations } from "@/lib/i18n/translations";
import type { DeliveryNote } from "@/types/delivery-note";
import DeliveryNotesPage from "./page";
import DeliveryNoteDetailPage from "./[id]/page";

const mocks = vi.hoisted(() => ({
  currentBusinessUnitId: "fulfilling-bu",
  availableBusinessUnitIds: ["fulfilling-bu"],
  rows: [] as DeliveryNote[],
  detail: null as DeliveryNote | null,
  isLoading: false,
  locale: "en" as "en" | "zh",
  receive: vi.fn(),
  isReceiving: false,
  receiveButton: undefined as ComponentProps<"button"> | undefined,
  acceptOverage: vi.fn(),
  isAcceptingOverage: false,
  acceptButton: undefined as ComponentProps<"button"> | undefined,
  receiptState: null as { values: unknown[]; index: number } | null,
}));

const businessUnits = [
  { id: "requesting-bu", code: "REQ", name: "Requesting Branch" },
  { id: "fulfilling-bu", code: "FUL", name: "Fulfilling Depot" },
];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useParams: () => ({ id: "transfer" }),
}));
vi.mock("next-intl", () => ({
  useLocale: () => mocks.locale,
  useTranslations: (namespace: "deliveryNotesPage" | "deliveryNoteDetailPage") => (key: string) =>
    translations[mocks.locale][namespace][key],
}));
vi.mock("react", async (load) => {
  const actual = await load<typeof import("react")>();
  return {
    ...actual,
    useState: (initialValue: unknown) => {
      const state = mocks.receiptState;
      if (!state) return actual.useState(initialValue);
      const index = state.index++;
      if (!(index in state.values)) {
        state.values[index] = typeof initialValue === "function" ? initialValue() : initialValue;
      }
      return [
        state.values[index],
        (value: unknown) => {
          state.values[index] = typeof value === "function" ? value(state.values[index]) : value;
        },
      ];
    },
  };
});
vi.mock("@/components/ui/button", async (load) => {
  const actual = await load<typeof import("@/components/ui/button")>();
  return {
    ...actual,
    Button: (props: ComponentProps<typeof actual.Button>) => {
      const t = translations[mocks.locale].deliveryNoteDetailPage;
      if (props.children === t.confirmReceive || props.children === t.receiving) {
        mocks.receiveButton = props;
      }
      if (Children.toArray(props.children).includes("Accept")) {
        mocks.acceptButton = props;
      }
      return <actual.Button {...props} />;
    },
  };
});
vi.mock("@/stores/businessUnitStore", () => ({
  useBusinessUnitStore: <T,>(
    selector: (state: {
      currentBusinessUnit: { id: string };
      availableBusinessUnits: typeof businessUnits;
    }) => T
  ) =>
    selector({
      currentBusinessUnit: { id: mocks.currentBusinessUnitId },
      availableBusinessUnits: businessUnits.filter((unit) =>
        mocks.availableBusinessUnitIds.includes(unit.id)
      ),
    }),
}));
vi.mock("@/hooks/useDeliveryNotes", () => {
  const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
  return {
    useDeliveryNotes: () => ({ data: { data: mocks.rows }, isLoading: mocks.isLoading }),
    useDeliveryNote: (id: string) => ({
      data: id ? mocks.detail : undefined,
      isLoading: mocks.isLoading,
      error: null,
    }),
    useDeliveryNoteAllocatableItems: () => ({ data: { data: [] }, isLoading: false }),
    useDeliveryNoteAllocationAvailability: () => ({
      data: { data: [] },
      isFetching: false,
      isError: false,
    }),
    useConfirmDeliveryNote: mutation,
    useCreateDeliveryNote: mutation,
    useDispatchDeliveryNote: mutation,
    useStartReceivingDeliveryNote: mutation,
    useVoidDeliveryNote: mutation,
    useAddDeliveryNoteItems: mutation,
    useAdjustDispatchedDeliveryNoteItem: mutation,
    useAcceptDeliveryNoteReceivingException: mutation,
    useAcceptDeliveryNoteReceivingOverage: () => ({
      mutateAsync: mocks.acceptOverage,
      isPending: mocks.isAcceptingOverage,
    }),
    useReceiveDeliveryNote: () => ({ mutateAsync: mocks.receive, isPending: mocks.isReceiving }),
    useRejectDeliveryNoteReceivingException: mutation,
    useRejectDeliveryNoteReceivingOverage: mutation,
  };
});
vi.mock("@/hooks/usePickLists", () => ({ useCreatePickList: () => ({ isPending: false }) }));
vi.mock("@/hooks/useStockRequests", () => ({ useStockRequests: () => ({ data: { data: [] } }) }));
vi.mock("@/hooks/useUsers", () => ({ useUsers: () => ({ data: { data: [] } }) }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { auth: {} } }));

const deliveryNote: DeliveryNote = {
  id: "transfer",
  company_id: "company",
  business_unit_id: "fulfilling-bu",
  requesting_business_unit_id: "requesting-bu",
  fulfilling_business_unit_id: "fulfilling-bu",
  requesting_business_unit: businessUnits[0],
  fulfilling_business_unit: businessUnits[1],
  dn_no: "DN-TRANSFER-001",
  status: "dispatched",
  requesting_warehouse_id: null,
  fulfilling_warehouse_id: "fulfilling-warehouse",
  fulfilling_warehouses: [],
  confirmed_at: null,
  picking_started_at: null,
  picking_started_by: null,
  picking_completed_at: null,
  picking_completed_by: null,
  dispatched_at: "2026-11-05T00:00:00Z",
  received_at: null,
  voided_at: null,
  void_reason: null,
  driver_name: null,
  driver_signature: null,
  helper_name: null,
  delivery_time: null,
  plate_number: null,
  notes: null,
  created_by: null,
  created_at: "2026-11-05T00:00:00Z",
  updated_by: null,
  updated_at: "2026-11-05T00:00:00Z",
};

const renderTransferCells = (code = deliveryNote.dn_no) => {
  const html = renderToStaticMarkup(<DeliveryNotesPage />);
  const row = html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)?.find((value) => value.includes(code));
  return row?.match(/<td\b[^>]*>[\s\S]*?<\/td>/g) ?? [];
};

beforeEach(() => {
  mocks.currentBusinessUnitId = "fulfilling-bu";
  mocks.availableBusinessUnitIds = ["fulfilling-bu"];
  mocks.rows = [deliveryNote];
  mocks.detail = deliveryNote;
  mocks.isLoading = false;
  mocks.locale = "en";
  mocks.receive.mockReset();
  mocks.isReceiving = false;
  mocks.receiveButton = undefined;
  mocks.acceptOverage.mockReset();
  mocks.isAcceptingOverage = false;
  mocks.acceptButton = undefined;
  mocks.receiptState = null;
});

it.each([
  {
    failure: "a batch date conflict",
    code: "DELIVERY_NOTE_BATCH_EXPIRATION_CONFLICT",
    messageKey: "receiveBatchExpirationConflict",
    locale: "en",
  },
  {
    failure: "a receiving access denial",
    code: "DELIVERY_NOTE_RECEIVING_FORBIDDEN",
    messageKey: "receiveForbidden",
    locale: "zh",
  },
] as const)(
  "keeps transfer receipt controls available after $failure",
  async ({ code, messageKey, locale }) => {
    mocks.locale = locale;
    const t = translations[locale].deliveryNoteDetailPage;
    mocks.currentBusinessUnitId = "requesting-bu";
    mocks.detail = { ...deliveryNote, requesting_warehouse_id: "requesting-warehouse" };
    mocks.receiptState = { values: [], index: 0 };
    mocks.receive.mockRejectedValue(
      new Error("Fallback API message", {
        cause: { code },
      })
    );
    const renderDetail = () => {
      if (mocks.receiptState) mocks.receiptState.index = 0;
      return renderToStaticMarkup(<DeliveryNoteDetailPage />);
    };

    expect(renderDetail()).toContain(t.confirmReceive);
    await mocks.receiveButton?.onClick?.({} as MouseEvent<HTMLButtonElement>);
    const failed = renderDetail();
    expect(failed).toContain(t[messageKey]);
    expect(failed).toContain(t.confirmReceive);
    expect(failed).not.toContain("Fallback API message");
    expect(mocks.receiveButton?.disabled).toBe(false);

    mocks.isReceiving = true;
    expect(renderDetail()).toContain(t.receiving);
    expect(mocks.receiveButton?.disabled).toBe(true);
    await mocks.receiveButton?.onClick?.({} as MouseEvent<HTMLButtonElement>);
    expect(mocks.receive).toHaveBeenCalledTimes(1);
  }
);

describe("delivery-note transfer business-unit labels", () => {
  it("lists both source warehouses on the same delivery note", () => {
    const warehouseAddress = {
      address_line1: null,
      address_line2: null,
      city: null,
      state: null,
      postal_code: null,
      country: null,
    };
    mocks.rows = [
      {
        ...deliveryNote,
        fulfilling_warehouse_id: null,
        fulfilling_warehouses: [
          {
            id: "first",
            warehouse_code: "WH-01",
            warehouse_name: "First warehouse",
            ...warehouseAddress,
          },
          {
            id: "second",
            warehouse_code: "WH-02",
            warehouse_name: "Second warehouse",
            ...warehouseAddress,
          },
        ],
      },
    ];

    const html = renderToStaticMarkup(<DeliveryNotesPage />);
    expect(html).toContain("WH-01, WH-02");
    expect(html.match(/DN-TRANSFER-001/g)).toHaveLength(1);
  });
  it.each(["requesting-bu", "fulfilling-bu"])(
    "shows only the other branch with access only to %s",
    (businessUnitId) => {
      mocks.currentBusinessUnitId = businessUnitId;
      mocks.availableBusinessUnitIds = [businessUnitId];
      const cells = renderTransferCells();
      const isRequesting = businessUnitId === "requesting-bu";
      expect(cells).toHaveLength(5);
      expect(cells[1]).toContain(isRequesting ? "Fulfilling Depot" : "Requesting Branch");
      expect(cells[1]).toContain(isRequesting ? "FUL" : "REQ");
      expect(cells[1]).toContain(isRequesting ? "Fulfilled By" : "Requested By");
      expect(cells[1]).not.toContain(isRequesting ? "Requesting Branch" : "Fulfilling Depot");
      expect(cells[1]).not.toContain(isRequesting ? "Requested By" : "Fulfilled By");
    }
  );

  it("uses document labels even before the business-unit switcher list is loaded", () => {
    mocks.availableBusinessUnitIds = [];
    const cells = renderTransferCells();
    expect(cells[1]).toContain("Requesting Branch");
    expect(cells[1]).not.toContain("Fulfilling Depot");
  });

  it("uses the translated empty value when a related summary is unavailable", () => {
    mocks.rows = [
      { ...deliveryNote, requesting_business_unit: null, fulfilling_business_unit: null },
    ];
    const cells = renderTransferCells();
    expect(cells[1]).toContain(translations.en.deliveryNotesPage.noValue);
    expect(cells[1]).not.toContain("Requesting Branch");
    expect(cells[1]).not.toContain("Fulfilling Depot");
  });

  it("uses the selected BU's perspective even when both memberships are available", () => {
    mocks.availableBusinessUnitIds = businessUnits.map((unit) => unit.id);
    expect(renderTransferCells()[1]).toContain("Requested By");
    mocks.currentBusinessUnitId = "requesting-bu";
    expect(renderTransferCells()[1]).toContain("Fulfilled By");
  });

  it("supports incoming and outgoing transfers in the same list", () => {
    mocks.rows = [
      deliveryNote,
      {
        ...deliveryNote,
        id: "incoming-transfer",
        dn_no: "DN-INCOMING-001",
        requesting_business_unit_id: "fulfilling-bu",
        fulfilling_business_unit_id: "another-bu",
        requesting_business_unit: businessUnits[1],
        fulfilling_business_unit: { id: "another-bu", code: "OTHER", name: "Other Supplier" },
      },
    ];
    const outgoing = renderTransferCells()[1];
    const incoming = renderTransferCells("DN-INCOMING-001")[1];
    expect(outgoing).toContain("Requested By");
    expect(outgoing).toContain("Requesting Branch");
    expect(incoming).toContain("Fulfilled By");
    expect(incoming).toContain("Other Supplier");
    expect(incoming).not.toContain("Fulfilling Depot");
  });

  it("keeps the loading table at the same five-column footprint", () => {
    mocks.isLoading = true;
    const html = renderToStaticMarkup(<DeliveryNotesPage />);
    expect(html.match(/<th\b/g)).toHaveLength(5);
    expect(html.match(/<td\b/g)).toHaveLength(8 * 5);
    expect(html).toContain(translations.en.deliveryNotesPage.otherBusinessUnit);
  });
});

describe("delivery-note detail business-unit perspective", () => {
  it.each(["requesting-bu", "fulfilling-bu"])(
    "hides the current business unit's card when selected BU is %s",
    (businessUnitId) => {
      mocks.currentBusinessUnitId = businessUnitId;
      const html = renderToStaticMarkup(<DeliveryNoteDetailPage />);
      const isRequesting = businessUnitId === "requesting-bu";
      expect(html).toContain(
        isRequesting ? "Fulfilling Business Unit" : "Requesting Business Unit"
      );
      expect(html).toContain(isRequesting ? "Fulfilling Depot" : "Requesting Branch");
      expect(html).not.toContain(
        isRequesting ? "Requesting Business Unit" : "Fulfilling Business Unit"
      );
      expect(html).not.toContain(isRequesting ? "Requesting Branch" : "Fulfilling Depot");
    }
  );

  it("follows the selected BU rather than the full membership list", () => {
    mocks.availableBusinessUnitIds = businessUnits.map((unit) => unit.id);
    expect(renderToStaticMarkup(<DeliveryNoteDetailPage />)).toContain("Requesting Business Unit");
    mocks.currentBusinessUnitId = "requesting-bu";
    const html = renderToStaticMarkup(<DeliveryNoteDetailPage />);
    expect(html).toContain("Fulfilling Business Unit");
    expect(html).not.toContain("Requesting Business Unit");
  });

  it("keeps the detail shell while data is loading", () => {
    mocks.detail = null;
    mocks.isLoading = true;
    const html = renderToStaticMarkup(<DeliveryNoteDetailPage />);
    expect(html).toContain(translations.en.deliveryNoteDetailPage.otherBusinessUnit);
    expect(html).toContain(translations.en.deliveryNoteDetailPage.linkedPickList);
    expect(html).not.toContain("Requesting Branch");
    expect(html).not.toContain("Fulfilling Depot");
  });

  it("translates the counterpart role and card label in Chinese", () => {
    mocks.locale = "zh";
    expect(renderTransferCells()[1]).toContain(translations.zh.deliveryNotesPage.requestedBy);
    const html = renderToStaticMarkup(<DeliveryNoteDetailPage />);
    expect(html).toContain(translations.zh.deliveryNoteDetailPage.requestingBusinessUnit);
    expect(html).not.toContain(translations.zh.deliveryNoteDetailPage.fulfillingBusinessUnit);
  });
});

const noteWithOverage: DeliveryNote = {
  ...deliveryNote,
  status: "received",
  can_view_receiving_details: true,
  delivery_note_items: [
    {
      id: "overage-line",
      company_id: deliveryNote.company_id,
      dn_id: deliveryNote.id,
      sr_id: "stock-request",
      sr_item_id: "stock-request-line",
      requesting_warehouse_id: "requesting-warehouse",
      fulfilling_warehouse_id: "fulfilling-warehouse",
      picked_source_warehouse_ids: [],
      item_id: "item",
      uom_id: "unit",
      allocated_qty: 10,
      picked_qty: 10,
      short_qty: 0,
      dispatched_qty: 10,
      received_qty: 12,
      receiving_status: "over",
      receiving_variance_qty: 2,
      receiving_overage_review_status: "pending_review",
      created_at: deliveryNote.created_at,
      updated_at: deliveryNote.updated_at,
      items: [{ item_name: "Polystyrene Moulding", item_code: "PM057WT000" }],
      units_of_measure: { code: "BOX" },
      stock_requests: { request_code: "SR-OVERAGE-001" },
    },
  ],
};

it("shows the code below the item name in both detail and overage rows", () => {
  mocks.currentBusinessUnitId = "requesting-bu";
  mocks.detail = noteWithOverage;

  const html = renderToStaticMarkup(<DeliveryNoteDetailPage />);
  const [itemDetails, overageReview] = html.match(/<table\b[^>]*>[\s\S]*?<\/table>/g) ?? [];
  const itemIdentity =
    'Polystyrene Moulding</div><div class="text-xs text-muted-foreground">PM057WT000</div>';

  expect(itemDetails).toContain(`${itemIdentity}</td>`);
  expect(overageReview).toContain(
    `${itemIdentity}<div class="text-xs text-muted-foreground">SR-OVERAGE-001</div></td>`
  );
});

it("leaves the overage in review with an actionable expiration error", async () => {
  const t = translations.en.deliveryNoteDetailPage;
  mocks.currentBusinessUnitId = "requesting-bu";
  mocks.detail = noteWithOverage;
  mocks.receiptState = { values: [], index: 0 };
  mocks.acceptOverage.mockRejectedValue(
    new Error("Fallback API message", { cause: { code: "DELIVERY_NOTE_EXPIRATION_INVALID" } })
  );
  const renderDetail = () => {
    if (mocks.receiptState) mocks.receiptState.index = 0;
    return renderToStaticMarkup(<DeliveryNoteDetailPage />);
  };

  renderDetail();
  expect(mocks.acceptButton?.disabled).toBe(false);
  await mocks.acceptButton?.onClick?.({} as MouseEvent<HTMLButtonElement>);
  const failed = renderDetail();
  expect(failed).toContain(t.receiveExpirationInvalid);
  expect(failed).toContain(t.receivingReviewPendingReview);
  expect(failed).not.toContain("Fallback API message");
  expect(mocks.acceptButton?.disabled).toBe(false);

  mocks.isAcceptingOverage = true;
  renderDetail();
  expect(mocks.acceptButton?.disabled).toBe(true);
  await mocks.acceptButton?.onClick?.({} as MouseEvent<HTMLButtonElement>);
  expect(mocks.acceptOverage).toHaveBeenCalledTimes(1);
});
