export function readReceivingLineChoice(errorPayload: unknown) {
  if (
    !errorPayload ||
    typeof errorPayload !== "object" ||
    !("code" in errorPayload) ||
    errorPayload.code !== "DELIVERY_NOTE_RECEIVING_LINE_AMBIGUOUS" ||
    !("details" in errorPayload)
  ) {
    return null;
  }

  const { details } = errorPayload;
  if (
    !details ||
    typeof details !== "object" ||
    !("itemId" in details) ||
    typeof details.itemId !== "string" ||
    !("itemUnitOptionId" in details) ||
    (details.itemUnitOptionId !== null && typeof details.itemUnitOptionId !== "string") ||
    !("batchNumber" in details) ||
    (details.batchNumber !== null && typeof details.batchNumber !== "string") ||
    !("locationId" in details) ||
    (details.locationId !== null && typeof details.locationId !== "string")
  ) {
    return null;
  }

  return {
    itemId: details.itemId,
    itemUnitOptionId: details.itemUnitOptionId,
    batchNumber: details.batchNumber,
    locationId: details.locationId,
  };
}
