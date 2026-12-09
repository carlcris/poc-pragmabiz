import { afterEach, expect, it, vi } from "vitest";
import { itemsApi } from "@/lib/api/items";
import { translations } from "@/lib/i18n/translations";
import { getItemActivationErrorMessage } from "./item-activation-errors";

afterEach(() => vi.unstubAllGlobals());

it("shows translated recovery guidance for forbidden activation and safely handles unknown failures", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: "Forbidden", code: "ITEM_ACTIVATION_FORBIDDEN" }, { status: 403 })
    )
    .mockResolvedValueOnce(Response.json({ error: "Internal database details" }, { status: 500 }));
  vi.stubGlobal("fetch", fetch);
  const itemMessages = translations.en.itemsPage;
  const toMessage = (error: unknown) =>
    getItemActivationErrorMessage(error, (key) => itemMessages[key]);

  await expect(
    itemsApi.setItemActivation("item", { isActive: true }).catch(toMessage)
  ).resolves.toBe("Ask an administrator for permission to edit inventory items.");
  await expect(
    itemsApi.setItemActivation("item", { isActive: false }).catch(toMessage)
  ).resolves.toBe("Could not update the item status. Try again.");
});
