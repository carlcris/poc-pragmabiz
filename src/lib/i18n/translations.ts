/**
 * Translation dictionaries for all supported languages
 *
 * Structure: translations[locale][namespace][key]
 */

import type { Locale } from "./index";

export type TranslationKeys = {
  loginErrors: {
    invalidInput: string;
    invalidCredentials: string;
    emailNotConfirmed: string;
    accountUnavailable: string;
    rateLimited: string;
    unavailable: string;
    networkError: string;
    timeout: string;
    vanNotAssigned: string;
  };
  mobileShell: {
    switchBusinessUnit: string;
  };
  mobilePickDetail: {
    positivePickQuantity: string;
    wholePackagePickQuantity: string;
    partialPickReason: string;
    pickSaved: string;
    pickSaveFailed: string;
    pickClaimLost: string;
    pickStockChanged: string;
    chooseLocation: string;
    chooseLocationHint: string;
    availableToPickQuantity: string;
    suggestedLocation: string;
    loadingLocations: string;
    previousLocations: string;
    nextLocations: string;
    cancelLocation: string;
    batchCode: string;
    quantityToPick: string;
    pickedLocationQuantity: string;
    unknownPickedLocation: string;
    pickUnit: string;
    availableToPick: string;
    remainingQuantityAvailable: string;
    otherLocations: string;
    shortByQuantity: string;
    loadMoreLocations: string;
    pickFromLocation: string;
    itemBatchQrRequired: string;
    noEligibleSource: string;
    sourceLookupFailed: string;
    sourceForbidden: string;
    startBeforeScan: string;
    qrNotOnList: string;
    alreadyPicked: string;
    otherPicker: string;
    differentQr: string;
    confirmAlternative: string;
    checkQuantity: string;
    qrContents: string;
    pasteQr: string;
    hideQrEntry: string;
    checkingQr: string;
    alternativeLocation: string;
    qrMatches: string;
    nextPick: string;
    linesLeft: string;
    location: string;
    map: string;
    pickQuantity: string;
    pickHereInstead: string;
  };
  mobileDashboard: {
    updatedTime: string;
    goodMorning: string;
    goodAfternoon: string;
    goodEvening: string;
    openTasksToday: string;
    inProgressCount: string;
    waitingCount: string;
    readyCount: string;
    startedCount: string;
    pendingCount: string;
    receiving: string;
    picking: string;
    receivingEmpty: string;
    pickingEmpty: string;
    allCaughtUp: string;
    noWorkHint: string;
    queueRowAccessibilityLabel: string;
    quickActions: string;
    quickReceive: string;
    quickPick: string;
    quickScanItem: string;
    quickProfile: string;
    continuePicking: string;
    nextUp: string;
    resume: string;
    start: string;
    linesProgress: string;
    lineCount: string;
    resumePicking: string;
    startPicking: string;
    pickListActionAccessibilityLabel: string;
    urgentStockRequests: string;
    urgentStockRequestsHint: string;
    noUrgentStockRequests: string;
    checkAnItem: string;
    checkAnItemHint: string;
    loadError: string;
  };
  common: {
    loading: string;
    error: string;
    success: string;
    confirm: string;
    yes: string;
    no: string;
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    create: string;
    new: string;
    search: string;
    filter: string;
    export: string;
    import: string;
    print: string;
    actions: string;
    status: string;
    name: string;
    code: string;
    description: string;
    notes: string;
    date: string;
    quantity: string;
    price: string;
    total: string;
    submit: string;
    close: string;
    add: string;
    item: string;
    items: string;
    customer: string;
    warehouse: string;
    select: string;
    search_: string;
    view: string;
    allStatuses: string;
    draft: string;
    preparing: string;
    completed: string;
    cancelled: string;
    active: string;
    inactive: string;
    activate: string;
    deactivate: string;
    usageCount: string;
    locked: string;
    loadMore: string;
    showPassword: string;
    hidePassword: string;
  };
  transactionEntryErrors: {
    inactive: string;
    unavailable: string;
    unauthorized: string;
    forbidden: string;
    invalid: string;
    notFound: string;
    notDraft: string;
    insufficientStock: string;
    accountingUnavailable: string;
  };
  vanSalesItemPicker: {
    loadFailed: string;
    retry: string;
    empty: string;
    noMatches: string;
    noAvailableItems: string;
    noCountableItems: string;
    search: string;
    stockQuantity: string;
    alreadyInCount: string;
    countSaveFailed: string;
  };
  forms: {
    required: string;
    invalid: string;
    saveSuccess: string;
    saveError: string;
    deleteConfirm: string;
    deleteSuccess: string;
    deleteError: string;
    noResults: string;
    selectItem: string;
    noDataFound: string;
  };
  inventoryItemSelect: {
    selectItem: string;
    allItems: string;
    searchItems: string;
    noItemsFound: string;
    loadingItems: string;
    loadError: string;
    retryLoadMore: string;
    outOfStock: string;
    lowStock: string;
    stockCount: string;
  };
  transformation: {
    transformations: string;
    transformation: string;
    template: string;
    templates: string;
    order: string;
    orders: string;
    newTransformation: string;
    newTemplate: string;
    transformationOrder: string;
    transformationTemplate: string;
    inputMaterials: string;
    inputMaterial: string;
    outputProducts: string;
    totalInputCost: string;
    totalOutputCost: string;
    costVariance: string;
    orderDate: string;
    plannedQuantity: string;
    plannedQuantityRatioHint: string;
    selectTemplateForPlannedQuantities: string;
    actualQuantity: string;
    planned: string;
    consumed: string;
    produced: string;
    unitCost: string;
    totalCost: string;
    scrap: string;
    prepare: string;
    complete: string;
    cancelOrder: string;
    prepareOrder: string;
    completeOrder: string;
    preparing: string;
    orderPrepared: string;
    orderCompleted: string;
    orderCancelled: string;
    notFound: string;
    prepareConfirmation: string;
    completeConfirmation: string;
    cancelConfirmation: string;
    manageTemplates: string;
    manageMaterialTransformations: string;
    orderCode: string;
    searchOrdersPlaceholder: string;
    noOrdersFound: string;
    createNewOrder: string;
    orderDetails: string;
    selectTemplate: string;
    selectWarehouse: string;
    warehouseItem: string;
    selectWarehouseItem: string;
    searchWarehouseItems: string;
    noWarehouseItems: string;
    loadingWarehouseItems: string;
    plannedExecutionDate: string;
    pickDate: string;
    createFromTemplate: string;
    createFromDescription: string;
    blankTemplate: string;
    currentBusinessUnitTemplate: string;
    otherBusinessUnitTemplate: string;
    selectCopySource: string;
    searchCopySources: string;
    noActiveCopySources: string;
    copySourceListError: string;
    loadingCopySources: string;
    loadingCopySource: string;
    copySourceLoadError: string;
    copySourceInvalidLayout: string;
    copyIndependenceNotice: string;
    copyOfTemplate: string;
    executeTransformation: string;
    actualConsumed: string;
    actualProduced: string;
    enterActualQuantities: string;
    difference: string;
    exceedsPlanned: string;
    wastedQuantity: string;
    wasteReason: string;
    enterWasteDetails: string;
    optional: string;
    tryAdjustingSearchOrStatus: string;
    notAvailable: string;
    dash: string;
    templateRequired: string;
    noTemplatesTitle: string;
    noTemplatesDescription: string;
    warehouseRequired: string;
    orderDateRequired: string;
    plannedQuantityGreaterThanZero: string;
    plannedQuantityWholeNumbersOnly: string;
    plannedQuantityInvalidRatio: string;
    orderCreatedSuccessfully: string;
    failedCreateTransformationOrder: string;
    createOrderBusinessUnitUnavailable: string;
    createOrderPermissionLost: string;
    createOrderTemplateUnavailable: string;
    createOrderWarehouseUnavailable: string;
    createOrderTemplateLinesRequired: string;
    createOrderTemplateItemUnavailable: string;
    searchTemplatesPlaceholder: string;
    loadingTemplates: string;
    retryLoadingTemplates: string;
    noActiveTemplates: string;
    noMatchingTemplates: string;
    templateListError: string;
    expectedYieldQuantityWithUom: string;
    expectedYieldAnnouncement: string;
    expectedYieldLine: string;
    orderNotesPlaceholder: string;
    createOrder: string;
    creatingOrder: string;
    itemColumn: string;
    perRunColumn: string;
    plannedQuantityColumn: string;
    unitColumn: string;
    plannedLineCount: string;
    plannedScale: string;
    plannedScaleValue: string;
    createPermissionRequired: string;
    createPermissionRequiredDescription: string;
    failedExecuteTransformation: string;
    completeOrderBusinessUnitUnavailable: string;
    completeOrderPermissionLost: string;
    completeOrderUnavailable: string;
    completeOrderStatusChanged: string;
    completeOrderLinesInvalid: string;
    completeOrderLinesChanged: string;
    completeOrderLinesDuplicate: string;
    completeOrderQuantitiesInvalid: string;
    completeOrderItemUnavailable: string;
    completeOrderInsufficientStock: string;
    failedOrderAction: string;
    noReasonProvided: string;
    totalExceedsPlanned: string;
    totalLessThanPlanned: string;
    wasteReasonRequired: string;
    totalAccounted: string;
    plannedAdditionalOutputs: string;
    plannedAdditionalOutputsDescription: string;
    noPlannedAdditionalOutputs: string;
    addAdditionalOutput: string;
    additionalOutputDialogDescription: string;
    selectAdditionalOutputItem: string;
    searchAdditionalOutputItems: string;
    noAdditionalOutputItems: string;
    additionalOutputItemsLoadError: string;
    additionalOutputItemRequired: string;
    quantityPerTemplate: string;
    baseUnit: string;
    selectItemForBaseUnit: string;
    baseUnitIsAutomatic: string;
    additionalOutputNotesPlaceholder: string;
    additionalOutputImageOptional: string;
    additionalOutputImageChoose: string;
    additionalOutputImageRequirements: string;
    additionalOutputImageRemove: string;
    additionalOutputImageTooLarge: string;
    additionalOutputImageInvalid: string;
    additionalOutputImageUploading: string;
    additionalOutputImageUploadFailed: string;
    additionalOutputImageUnavailable: string;
    additionalOutputImagesLoading: string;
    additionalOutputImagesLoadError: string;
    additionalOutputImagesRetry: string;
    additionalOutputImagePreview: string;
    additionalOutputImageView: string;
    additionalOutputImageLoadError: string;
    addOutput: string;
    removeAdditionalOutput: string;
    primaryOutput: string;
    additionalOutput: string;
  };
  transformationTemplateDetail: {
    sheetLayoutKind: string;
    recipeKind: string;
    notUsedYet: string;
    usedInOrders: string;
    consumes: string;
    produces: string;
    alsoProduces: string;
    notCutFromSheet: string;
    selectItemHint: string;
    parentSheetSize: string;
    cutSizeValue: string;
    cutSizes: string;
    dimensionValue: string;
    quantityWithUnit: string;
    pieceRanges: string;
    noMappedPieces: string;
    piecesLabel: string;
    sheetUsedLabel: string;
    leftoversLabel: string;
    leftover: string;
    leftoverDescription: string;
    unmappedPiece: string;
    pieceButtonLabel: string;
    unmappedPieceButtonLabel: string;
    leftoverButtonLabel: string;
    piecePosition: string;
    pieceInspectorRegion: string;
    pieceInspectorHint: string;
    sheetLayoutRegion: string;
    templateImageRegion: string;
    viewTemplateImage: string;
    templateImageAlt: string;
    noLayoutPreview: string;
    noInputs: string;
    noOutputs: string;
    description: string;
    locked: string;
  };
  framingDialog: {
    stockHint: string;
    noRateForMode: string;
    configureSection: string;
    singleMat: string;
    doubleMat: string;
    tripleMat: string;
    noMatting: string;
    noBoardChosen: string;
    noneChosen: string;
    noGlazing: string;
    border: string;
    sheetsLabel: string;
    addTitle: string;
    editTitle: string;
    chopJoinLede: string;
    framingLede: string;
    chopJoinMode: string;
    framingMode: string;
    frameSection: string;
    moulding: string;
    selectMoulding: string;
    chooseMouldingFirst: string;
    mouldingRateMissing: string;
    fittingItemsMissing: string;
    length: string;
    width: string;
    frameWidth: string;
    frameRate: string;
    quantity: string;
    sizeModeArtwork: string;
    sizeModeOutside: string;
    sizeModeArtworkHint: string;
    sizeModeOutsideHint: string;
    mattingSection: string;
    boardSource: string;
    storeBoard: string;
    customerBoard: string;
    addMatLayer: string;
    topMat: string;
    secondMat: string;
    thirdMat: string;
    removeLayer: string;
    selectMatBoard: string;
    borderL: string;
    borderW: string;
    revealL: string;
    revealW: string;
    ratePerSqIn: string;
    ratePerInch: string;
    discountRate: string;
    topMatHint: string;
    additionalInstructions: string;
    lowerMatHint: string;
    linkAxes: string;
    unlinkAxes: string;
    linkedHint: string;
    unlinkedHint: string;
    matBorder: string;
    zoomPreview: string;
    zoomPreviewHint: string;
    borderSingleHint: string;
    borderSharedHint: string;
    revealsFixed: string;
    borderTooNarrow: string;
    glazingSection: string;
    selectGlazing: string;
    sheets: string;
    cutToMatOuter: string;
    backingSection: string;
    selectBacking: string;
    flexipoints: string;
    multipoints: string;
    lSupport: string;
    small: string;
    big: string;
    fractionFor: string;
    matOuter: string;
    frameOutside: string;
    footage: string;
    lineTotal: string;
    billedLinesCount: string;
    billedAsOneLine: string;
    finishedFrameLine: string;
    cancel: string;
    saveChanges: string;
    addToQuotation: string;
    saveToQuotation: string;
  };
  putawayStationPage: {
    title: string;
    description: string;
    openTasks: string;
    taskCount: string;
    searchPlaceholder: string;
    statusFilter: string;
    openTasksFilter: string;
    completedTasksFilter: string;
    allTasksFilter: string;
    apply: string;
    source: string;
    item: string;
    warehouse: string;
    assignAtPutaway: string;
    unit: string;
    qtyPerUnit: string;
    totalQty: string;
    status: string;
    statusPending: string;
    statusPartial: string;
    statusCompleted: string;
    statusCancelled: string;
    action: string;
    loading: string;
    empty: string;
    refreshing: string;
    select: string;
    postTitle: string;
    reprintTitle: string;
    location: string;
    loadingLocations: string;
    selectLocation: string;
    batchCode: string;
    quantity: string;
    printBoxLabels: string;
    printBoxLabelsDescription: string;
    labelCount: string;
    qtyPerLabel: string;
    post: string;
    postAndPrint: string;
    postPutawaySuccess: string;
    postPutawayError: string;
    postExpirationInvalid: string;
    postReceiptUnavailable: string;
    postTimezoneInvalid: string;
    putawayLabelReference: string;
    printLabelsSuccess: string;
    printLabelsError: string;
    reprintLabels: string;
    noLabelsToPrint: string;
    reprintLabelsSuccess: string;
    reprintLabelsError: string;
    selectTask: string;
    pagination: string;
    previous: string;
    next: string;
  };
  pagination: {
    rowsPerPage: string;
    pageOf: string;
    showing: string;
    goToFirstPage: string;
    goToPreviousPage: string;
    goToNextPage: string;
    goToLastPage: string;
    previous: string;
    next: string;
  };
  navigation: Record<string, string>;
  quickActions: {
    label: string;
    utilitiesLabel: string;
    addItem: string;
    newStockRequisition: string;
    newStockRequest: string;
    newQuotation: string;
    newSalesOrder: string;
    unitConverter: string;
  };
  itemCategorySelect: {
    allCategories: string;
    selectCategory: string;
    searchPlaceholder: string;
    empty: string;
    loading: string;
    loadError: string;
    retryLoadMore: string;
  };
  itemCategoriesPage: {
    title: string;
    description: string;
    searchCategories: string;
    category: string;
    shelfLife: string;
    lastUpdated: string;
    notSet: string;
    filterByExpiration: string;
    filterAll: string;
    filterSet: string;
    filterNotSet: string;
    filterWithCount: string;
    durationDays: string;
    durationMonths: string;
    durationYears: string;
    durationYearsAndMonths: string;
    empty: string;
    loadError: string;
    retry: string;
    viewForbidden: string;
    editExpirationFor: string;
    moreActionsFor: string;
    expirationRule: string;
    noAutomaticExpiration: string;
    noAutomaticExpirationDescription: string;
    yearsAndMonths: string;
    yearsAndMonthsDescription: string;
    days: string;
    daysDescription: string;
    months: string;
    years: string;
    durationRangeHint: string;
    yearsInvalid: string;
    monthsInvalid: string;
    calendarTotalInvalid: string;
    invalidDaysDuration: string;
    previewExpiresOn: string;
    previewNoExpiration: string;
    previewUnavailable: string;
    howRuleApplies: string;
    ruleNewBatchesOnly: string;
    ruleSupplierReceivingDate: string;
    ruleMovesKeepSourceDate: string;
    invalidSettings: string;
    categoryUnavailable: string;
    editForbidden: string;
    signInRequired: string;
    saveError: string;
    saveSuccess: string;
    saving: string;
  };
  warehouseSelect: {
    allWarehouses: string;
    selectWarehouse: string;
    searchPlaceholder: string;
    empty: string;
    loading: string;
  };
  warehouseLocationSelect: {
    noLocation: string;
    selectLocation: string;
    selectWarehouseFirst: string;
    searchPlaceholder: string;
    empty: string;
    loading: string;
  };
  businessUnitSwitcher: {
    company: string;
    businessUnit: string;
    noBusinessUnit: string;
    default: string;
    loading: string;
    retry: string;
    noMatches: string;
    noCompanyUnits: string;
    noUnits: string;
    searchPlaceholder: string;
    selectBusinessUnit: string;
    loadError: string;
  };
  businessUnitSelect: {
    selectBusinessUnit: string;
    searchPlaceholder: string;
    empty: string;
    loading: string;
    selectWarehouse: string;
    searchWarehousePlaceholder: string;
    emptyWarehouses: string;
    loadingWarehouses: string;
  };
  unitConverter: {
    title: string;
    description: string;
    close: string;
    conversionMode: string;
    imperialSystem: string;
    metricSystem: string;
    imperialToMetric: string;
    metricToImperial: string;
    measurementType: string;
    value: string;
    valuePlaceholder: string;
    from: string;
    to: string;
    swapUnits: string;
    result: string;
    invalidValue: string;
    length: string;
    mass: string;
    volume: string;
    temperature: string;
    inch: string;
    foot: string;
    yard: string;
    mile: string;
    millimeter: string;
    centimeter: string;
    meter: string;
    kilometer: string;
    ounce: string;
    pound: string;
    gram: string;
    kilogram: string;
    teaspoon: string;
    tablespoon: string;
    fluidOunce: string;
    cup: string;
    pint: string;
    quart: string;
    gallon: string;
    milliliter: string;
    liter: string;
    fahrenheit: string;
    celsius: string;
  };
  manufacturingFloorPage: {
    title: string;
    subtitle: string;
    materialShortageBlocksStart: string;
    materialShortage: string;
    residualMaterialsNotice: string;
    updateSuccess: string;
    updateFailed: string;
    viewJobOrder: string;
    jobOrder: string;
    jobOrderPreviewDescription: string;
    jobOrderLoadError: string;
    retryJobOrder: string;
  };
  frameJobOrdersPage: {
    title: string;
    subtitle: string;
    printJo: string;
  };
  frameJobOrderDetailsPage: {
    backToJobOrders: string;
    productionSent: string;
    productionFailed: string;
    requisitionLoadFailed: string;
    retryRequisition: string;
    materialRequest: {
      title: string;
      description: string;
      warehouse: string;
      requested: string;
      approved: string;
      issued: string;
      material: string;
      requestQuantity: string;
      issuedQuantity: string;
      statusDraft: string;
      statusApproved: string;
      statusIssued: string;
      emptyDescription: string;
      noStockManagedMaterials: string;
      create: string;
      creating: string;
      approve: string;
      approving: string;
      issue: string;
      issuing: string;
      cancel: string;
      dialogTitle: string;
      dialogDescription: string;
    };
    success: {
      create: string;
      approve: string;
      issue: string;
      cancel: string;
    };
    errors: {
      invalid: string;
      unauthorized: string;
      contextInvalid: string;
      permissionDenied: string;
      warehouseRequired: string;
      warehouseInvalid: string;
      jobNotFound: string;
      jobClosed: string;
      activeExists: string;
      noOutstandingMaterials: string;
      materialUnavailable: string;
      tooLarge: string;
      notFound: string;
      statusChanged: string;
      stockUnavailable: string;
      insufficientStock: string;
      reservationMissing: string;
      failed: string;
    };
  };
  warehousesPage: {
    title: string;
    subtitle: string;
    createWarehouse: string;
    searchPlaceholder: string;
    statusPlaceholder: string;
    allStatus: string;
    loadingError: string;
    empty: string;
    location: string;
    manager: string;
    contact: string;
    locations: string;
    floorMap: string;
    moreActionsFor: string;
    deleteTitle: string;
    deleteDescription: string;
    deleteDescriptionWithName: string;
    deleteSuccess: string;
    deleteError: string;
    notFoundError: string;
    contextRequiredError: string;
  };
  pickAllocationScope: {
    scopeInvalid: string;
    insufficient: string;
    sourceUnavailable: string;
    alreadyActive: string;
    forbidden: string;
    failed: string;
    created: string;
    title: string;
    description: string;
  };
  warehouseLocationsPage: {
    deleteLocation: string;
    deleteLocationTitle: string;
    deleteLocationDescription: string;
    locationDeleted: string;
    deleteLocationError: string;
    deleteLocationInUse: string;
    deletingLocation: string;
    deleteLocationForbidden: string;

    editConflict: string;
    parentLocation: string;
    parentHelp: string;
    locationPath: string;
    warehouseRoot: string;
    searchLocations: string;
    hierarchyHelp: string;
    subtreeQuantity: string;
    openLocation: string;
    parentInvalid: string;
    hierarchyCycle: string;
    hasChildren: string;
    locationInUse: string;
    locationIsPreferred: string;
    ownershipImmutable: string;
    typeZone: string;
    typeAisle: string;
    typeRack: string;
    typeShelf: string;
    typeBin: string;
    typeCrate: string;

    title: string;
    subtitle: string;
    addLocation: string;
    loadErrorTitle: string;
    loadErrorDescription: string;
    emptyTitle: string;
    emptyDescription: string;
    code: string;
    name: string;
    type: string;
    capacity: string;
    occupancy: string;
    status: string;
    actions: string;
    active: string;
    inactive: string;
    edit: string;
    disable: string;
    enable: string;
    editTitle: string;
    addTitle: string;
    editDescription: string;
    addDescription: string;
    codeGenerated: string;
    codeTooLong: string;
    codeReadOnly: string;
    namePlaceholder: string;
    locationType: string;
    selectType: string;
    maxCapacity: string;
    maxCapacityPlaceholder: string;
    maxCapacityHelp: string;
    activeHelp: string;
    cancel: string;
    saving: string;
    updateLocation: string;
    createLocation: string;
    createdSuccess: string;
    updatedSuccess: string;
    createError: string;
    updateError: string;
    capacityPositive: string;
    invalidLocation: string;
    codeExists: string;
    capacityRequiresStorable: string;
    locationNotFound: string;
    capacityEmpty: string;
    capacityPartial: string;
    capacityFull: string;
    capacityOver: string;
    capacityNotConfigured: string;
    capacityNotStorable: string;
    addSublocation: string;
    addInside: string;
    addSublocationTitle: string;
    addSublocationDescription: string;
    insideLabel: string;
    warehouseLevel: string;
    changeParent: string;
    typeSuggested: string;
    typeHelp: string;
    use: string;
    useStoreAndPick: string;
    useStoreAndPickHelp: string;
    useStoreOnly: string;
    useStoreOnlyHelp: string;
    useOrganizeOnly: string;
    useOrganizeOnlyHelp: string;
    addressPreview: string;
    addressPreviewHelp: string;
    addressPreviewEmpty: string;
    addressPreviewLoading: string;
    saveAndAddAnother: string;
    createSublocation: string;
    emptyChildrenTitle: string;
    emptyChildrenDescription: string;
    structure: string;
    structureLabel: string;
    structureDescription: string;
    treeLoadingProgress: string;
    treeRetry: string;
    expandAll: string;
    collapseAll: string;
    viewAllInTable: string;
    treeLoadError: string;
    searchScope: string;
    searchThisBranch: string;
    searchWholeWarehouse: string;
    searchInBranch: string;
    showInHierarchy: string;
    move: string;
    moreActionsFor: string;
    stockHere: string;
    includingSublocations: string;
    sublocationCount: string;
    moveUnavailable: string;
    reasonBranchInUse: string;
    reasonActiveChildren: string;
    reasonParentInactive: string;
    reasonUsedHere: string;
    reasonReservedHere: string;
    moveTitle: string;
    moveDescription: string;
    moveInto: string;
    moveExcludedHelp: string;
    moveBlockedTitle: string;
    moveBlockedDescription: string;
    blockedOnHand: string;
    blockedReserved: string;
    blockedPutaway: string;
    blockedAlternative: string;
    moveSublocationsImpact: string;
    moveStockUnchanged: string;
    moveSubmit: string;
    moveSuccess: string;
    moveError: string;
    close: string;
    useMoveToChangeParent: string;
    renameImpact: string;
    locationMissingTitle: string;
    locationMissingDescription: string;
    backToWarehouseLevel: string;
    emptySearchTitle: string;
    emptySearchDescription: string;
    addMultiple: string;
    addMultipleTitle: string;
    addMultipleSublocationsTitle: string;
    addMultipleDescription: string;
    batchNumbering: string;
    batchFrom: string;
    batchTo: string;
    batchNamePrefix: string;
    batchCapacityEach: string;
    batchCreateActive: string;
    batchPreview: string;
    batchPreviewSummary: string;
    batchPreviewError: string;
    batchAllOrNothing: string;
    batchCreateButton: string;
    batchCreateError: string;
    batchRangeWholeNumbers: string;
    batchRangeLimit: string;
    batchInvalid: string;
    batchCreated: string;
    copyStructure: string;
    copyTitle: string;
    copyDescription: string;
    copyInto: string;
    copyDestinationHelp: string;
    copyRename: string;
    copyNameFind: string;
    copyNameReplace: string;
    copyRenameHelp: string;
    copyPreviewSummary: string;
    copyPreviewError: string;
    copyNotCopied: string;
    copyButton: string;
    copyError: string;
    copyCreated: string;
    copyInvalid: string;
    copyTooLarge: string;
    browse: string;
    browseTitle: string;
    browseDescription: string;
    showMoreLocations: string;
  };
  warehouseFloorMap: {
    floor: string;
    floorLabel: string;
    floorNumber: string;
    selectFloor: string;
    searchFloors: string;
    loadingFloors: string;
    noFloors: string;
    addFloor: string;
    openFloor: string;
    invalidFloorNumber: string;
    discardTitle: string;
    discardDescription: string;
    keepEditing: string;
    discardChanges: string;
    versionConflict: string;
    rackFloorConflict: string;
    invalidMap: string;
    reloadError: string;
    reloadMap: string;
    warehouseUnavailable: string;
    signInAgain: string;
    title: string;
    subtitle: string;
    mapName: string;
    image: string;
    uploadImage: string;
    replaceImage: string;
    imageHelp: string;
    rack: string;
    selectRack: string;
    searchRack: string;
    noRack: string;
    loadingRacks: string;
    drawHelp: string;
    mappedRacks: string;
    noMappedRacks: string;
    removeMapping: string;
    save: string;
    saving: string;
    loadError: string;
    saveSuccess: string;
    saveError: string;
    savePermissionError: string;
    imageRequired: string;
    imageDecodeError: string;
    rackRequired: string;
    mappingTooSmall: string;
    locationsLink: string;
    readOnlyTitle: string;
    readOnlyDescription: string;
    noMapConfigured: string;
  };
  warehouseForm: {
    createTitle: string;
    editTitle: string;
    createDescription: string;
    editDescription: string;
    codeLabel: string;
    nameLabel: string;
    descriptionLabel: string;
    locationInformation: string;
    contactInformation: string;
    addressLabel: string;
    cityLabel: string;
    stateLabel: string;
    postalCodeLabel: string;
    countryLabel: string;
    phoneLabel: string;
    emailLabel: string;
    activeStatusLabel: string;
    activeStatusDescription: string;
    codePlaceholder: string;
    namePlaceholder: string;
    descriptionPlaceholder: string;
    addressPlaceholder: string;
    cityPlaceholder: string;
    statePlaceholder: string;
    postalCodePlaceholder: string;
    countryPlaceholder: string;
    phonePlaceholder: string;
    emailPlaceholder: string;
    saving: string;
    createAction: string;
    updateAction: string;
    createSuccess: string;
    updateSuccess: string;
    createError: string;
    updateError: string;
    codeConflictError: string;
    notFoundError: string;
    contextRequiredError: string;
    missingCompany: string;
  };
  warehouseValidation: {
    codeRequired: string;
    codeMax: string;
    codeFormat: string;
    nameRequired: string;
    nameMax: string;
    descriptionMax: string;
    addressMax: string;
    cityMax: string;
    stateMax: string;
    postalCodeMax: string;
    countryMax: string;
    phoneMax: string;
    emailInvalid: string;
    emailMax: string;
  };
  dashboardPage: {
    goodMorning: string;
    goodAfternoon: string;
    goodEvening: string;
    greetingWithName: string;
    greetingWithoutName: string;
    updatedAt: string;
    refresh: string;
    refreshing: string;
    loadErrorTitle: string;
    loadError: string;
    refreshError: string;
    retry: string;
    summaryLabel: string;
    toPick: string;
    toPickHint: string;
    incomingShipments: string;
    incomingShipmentsHint: string;
    stockRequests: string;
    stockRequestsHint: string;
    urgentCount: string;
    allClearTitle: string;
    allClearDescription: string;
  };
  warehouseDashboard: {
    operationalQueue: string;
    queueLabel: string;
    pickListTab: string;
    incomingTab: string;
    requestsTab: string;
    requestsTabShort: string;
    noItemsToPick: string;
    noIncomingDeliveries: string;
    noPendingRequests: string;
    documentColumn: string;
    priorityColumn: string;
    statusColumn: string;
    createdByColumn: string;
    supplierColumn: string;
    requestedByColumn: string;
    itemsColumn: string;
    createdColumn: string;
    etaColumn: string;
    requiredColumn: string;
    actionColumn: string;
    open: string;
    itemsCount: string;
    shownCount: string;
    viewAllPickLists: string;
    viewAllLoadLists: string;
    viewAllStockRequests: string;
    today: string;
    lateDate: string;
    noEta: string;
    unknownUser: string;
    unknownSupplier: string;
    status_pending: string;
    status_in_progress: string;
    status_paused: string;
    status_in_transit: string;
    status_receiving: string;
    status_submitted: string;
    status_approved: string;
    status_other: string;
    priority_high: string;
    priority_urgent: string;
    stockAttention: string;
    outOfStock: string;
    belowReorder: string;
    noOutOfStockItems: string;
    noLowStockItems: string;
    reorderAt: string;
    viewAllInventory: string;
    recentStockMovements: string;
    noRecentStockMovements: string;
    movementType_in: string;
    movementType_out: string;
    movementType_transfer: string;
    movementType_adjustment: string;
    movementType_other: string;
    justNow: string;
    minutesAgo: string;
    hoursAgo: string;
  };
  operationsOverview: {
    title: string;
    rangeLabel: string;
    range7: string;
    range14: string;
    range30: string;
    loadErrorTitle: string;
    loadError: string;
    retry: string;
    showTable: string;
    showChart: string;
    dateColumn: string;
    movementsTitle: string;
    movementsSubtitle: string;
    stockIn: string;
    stockOut: string;
    stockInShort: string;
    stockOutShort: string;
    movementsAria: string;
    healthTitle: string;
    healthSubtitle: string;
    itemsLabel: string;
    inStock: string;
    belowReorder: string;
    fullyReserved: string;
    outOfStock: string;
    healthAria: string;
    arrivalsTitle: string;
    arrivalsSubtitle: string;
    overdueCount: string;
    arrivalsColumn: string;
    arrivalsAria: string;
    pipelineTitle: string;
    pipelineSubtitle: string;
    stage_confirmed: string;
    stage_in_transit: string;
    stage_arrived: string;
    stage_receiving: string;
    stage_pending_approval: string;
    workAgeTitle: string;
    workAgeSubtitle: string;
    workAgeLegend: string;
    age_under1: string;
    age_1to3: string;
    age_4to7: string;
    age_over7: string;
    workPickLists: string;
    workStockRequests: string;
    workIncoming: string;
    workAgeAria: string;
    expiringTitle: string;
    expiringSubtitle: string;
    expiredCount: string;
    withinSevenDays: string;
    itemColumn: string;
    batchColumn: string;
    warehouseColumn: string;
    onHandColumn: string;
    expiresColumn: string;
    statusColumn: string;
    expiresToday: string;
    daysLeft: string;
    expiresOn: string;
    noExpiringBatches: string;
    openReports: string;
    slowTitle: string;
    slowSubtitle: string;
    slowItemsLabel: string;
    noSlowMoving: string;
    daysIdle: string;
    neverMoved: string;
    noArrivals: string;
    noInbound: string;
    noOpenWork: string;
  };
  notificationsPage: {
    title: string;
    subtitle: string;
    filter: string;
    all: string;
    unread: string;
    empty: string;
    emptyMenu: string;
    new: string;
    markAsRead: string;
    viewAll: string;
    reorderTitle: string;
    reorderCriticalTitle: string;
    reorderStockoutTitle: string;
    reorderStockoutMessage: string;
    reorderBelowPointMessage: string;
    reorderFallbackMessage: string;
  };
  userMenu: {
    myProfile: string;
    myPreferences: string;
    changePassword: string;
    logOut: string;
    signingOut: string;
    farewell: string;
    farewellNamed: string;
  };
  profilePage: {
    title: string;
    subtitle: string;
    loadErrorTitle: string;
    loadError: string;
    accountTitle: string;
    accountDescription: string;
    username: string;
    email: string;
    company: string;
    memberSince: string;
    lastLogin: string;
    notAvailable: string;
    personalTitle: string;
    personalDescription: string;
    firstName: string;
    lastName: string;
    phone: string;
    saveChanges: string;
    saveSuccess: string;
    saveError: string;
    firstNameRequired: string;
    firstNameTooLong: string;
    lastNameTooLong: string;
    phoneTooLong: string;
    rolesTitle: string;
    rolesDescription: string;
    allBusinessUnits: string;
    noRoles: string;
  };
  changePasswordPage: {
    title: string;
    subtitle: string;
    formTitle: string;
    formDescription: string;
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    newPasswordHint: string;
    submit: string;
    saveSuccess: string;
    currentPasswordRequired: string;
    newPasswordTooShort: string;
    newPasswordTooLong: string;
    confirmPasswordMismatch: string;
    errorInvalidInput: string;
    errorCurrentIncorrect: string;
    errorSamePassword: string;
    errorWeakPassword: string;
    errorRateLimited: string;
    errorUnavailable: string;
  };
  preferencesPage: {
    title: string;
    subtitle: string;
    displayTitle: string;
    displayDescription: string;
  };
  fontSizeSettings: {
    title: string;
    description: string;
    size_small: string;
    size_medium: string;
    size_large: string;
    size_extraLarge: string;
    preview: string;
  };
  accessDeniedPage: {
    title: string;
    resourceNeedAll: string;
    resourceNeedOne: string;
    resourceNeedView: string;
    noPermission: string;
    supportMessage: string;
    goBack: string;
    goHome: string;
    logout: string;
    loading: string;
    errorCode: string;
  };
  sessionInvalidDialog: {
    title: string;
    description: string;
    action: string;
    redirecting: string;
  };
  chartOfAccountsPage: {
    title: string;
    subtitle: string;
    newAccount: string;
    searchPlaceholder: string;
    accountType: string;
    allTypes: string;
    allStatus: string;
    totalAccounts: string;
    assets: string;
    liabilities: string;
    revenue: string;
    accountNumber: string;
    accountName: string;
    type: string;
    level: string;
    system: string;
    systemAccount: string;
    loading: string;
    empty: string;
    unknown: string;
    viewActions: string;
    active: string;
    inactive: string;
    asset: string;
    liability: string;
    equity: string;
    expense: string;
    cogs: string;
  };
  journalsPage: {
    title: string;
    subtitle: string;
    newJournalEntry: string;
    searchPlaceholder: string;
    source: string;
    allSources: string;
    totalEntries: string;
    posted: string;
    draft: string;
    totalDebits: string;
    journalCode: string;
    date: string;
    reference: string;
    debit: string;
    credit: string;
    loading: string;
    empty: string;
    viewJournalEntry: string;
    printJournalEntry: string;
    ar: string;
    ap: string;
    inventory: string;
    manual: string;
  };
  journalEntryFormDialog: {
    loadAccountsError: string;
    minLinesError: string;
    unbalancedError: string;
    unbalancedDescription: string;
    accountRequiredError: string;
    debitCreditRequiredError: string;
    createError: string;
    createSuccess: string;
    createSuccessDescription: string;
    title: string;
    description: string;
    postingDate: string;
    referenceCode: string;
    referencePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    journalLines: string;
    addLine: string;
    account: string;
    selectAccount: string;
    lineDescriptionPlaceholder: string;
    debit: string;
    credit: string;
    totals: string;
    totalDebit: string;
    totalCredit: string;
    difference: string;
    balanced: string;
    notBalanced: string;
    creating: string;
    createAction: string;
  };
  journalEntryViewDialog: {
    postError: string;
    postSuccess: string;
    postSuccessDescription: string;
    title: string;
    noDescription: string;
    postingDate: string;
    sourceModule: string;
    referenceCode: string;
    postedAt: string;
    journalLines: string;
    lineNumber: string;
    account: string;
    descriptionLabel: string;
    debit: string;
    credit: string;
    totals: string;
    balanced: string;
    outOfBalance: string;
    difference: string;
    createdAt: string;
    lastUpdated: string;
    posting: string;
    postToGl: string;
  };
  generalLedgerPage: {
    title: string;
    subtitle: string;
    export: string;
    print: string;
    account: string;
    selectAccount: string;
    fromDate: string;
    toDate: string;
    loading: string;
    viewLedger: string;
    openingBalance: string;
    closingBalance: string;
    totalDebits: string;
    totalCredits: string;
    netChange: string;
    date: string;
    journalCode: string;
    descriptionLabel: string;
    source: string;
    reference: string;
    debit: string;
    credit: string;
    balance: string;
    noTransactions: string;
    notAvailable: string;
  };
  trialBalancePage: {
    title: string;
    subtitle: string;
    export: string;
    print: string;
    asOfDate: string;
    loading: string;
    generateReport: string;
    asOf: string;
    balanced: string;
    notBalanced: string;
    totalDebits: string;
    totalCredits: string;
    difference: string;
    accountNumber: string;
    accountName: string;
    type: string;
    debit: string;
    credit: string;
    noActivity: string;
    total: string;
    notAvailable: string;
  };
  adminUsersPage: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    all: string;
    active: string;
    inactive: string;
    user: string;
    username: string;
    created: string;
    loadError: string;
    emptyTitle: string;
    emptyDescription: string;
    manageRoles: string;
    viewPermissions: string;
    deactivate: string;
    activate: string;
    statusUpdatedActive: string;
    statusUpdatedInactive: string;
    statusUpdateError: string;
  };
  adminActivityLogsPage: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    timeRange: string;
    today: string;
    yesterday: string;
    last7Days: string;
    last30Days: string;
    customRange: string;
    startDate: string;
    endDate: string;
    outcome: string;
    source: string;
    allOutcomes: string;
    allSources: string;
    succeeded: string;
    failed: string;
    web: string;
    mobile: string;
    tablet: string;
    api: string;
    system: string;
    applyFilters: string;
    resetFilters: string;
    time: string;
    activity: string;
    actor: string;
    resource: string;
    loadError: string;
    emptyTitle: string;
    emptyDescription: string;
    unknownActor: string;
    noStatus: string;
  };
  adminUserRolesDialog: {
    title: string;
    description: string;
    currentRoles: string;
    noRoles: string;
    unknownBusinessUnit: string;
    assignNewRole: string;
    role: string;
    businessUnit: string;
    selectRole: string;
    selectBusinessUnit: string;
    system: string;
    assignRole: string;
    assigning: string;
    selectRoleAndBusinessUnit: string;
    roleAssignedSuccess: string;
    roleAssignedError: string;
    roleAlreadyAssignedError: string;
    roleManagementForbiddenError: string;
    roleSelectionStaleError: string;
    roleAssignmentMissingError: string;
    roleRemovedSuccess: string;
    roleRemovedError: string;
  };
  adminUserPermissionsDialog: {
    title: string;
    description: string;
    activePermissions: string;
    searchPlaceholder: string;
    noSearchResults: string;
    noPermissions: string;
    resource: string;
    showingSummary: string;
  };
  adminRolesPage: {
    title: string;
    subtitle: string;
    createRole: string;
    searchPlaceholder: string;
    role: string;
    type: string;
    created: string;
    loadError: string;
    emptyTitle: string;
    emptyDescription: string;
    noDescription: string;
    system: string;
    custom: string;
    permissions: string;
    cannotDeleteSystemRoles: string;
    roleDeletedSuccess: string;
    roleDeletedError: string;
    deleteTitle: string;
    deleteDescription: string;
    deleting: string;
  };
  adminRolePermissionsDialog: {
    title: string;
    description: string;
    systemRole: string;
    searchPlaceholder: string;
    noSearchResults: string;
    noPermissionsInSystem: string;
    available: string;
    assignedSummary: string;
    shownSummary: string;
    saving: string;
    saveChanges: string;
    permissionsUpdatedSuccess: string;
    permissionsUpdatedError: string;
    viewPermissionRequiredError: string;
    additionalCapabilities: string;
    moduleAccessDescription: string;
    permissionCount: string;
    actionUnavailable: string;
    modules: {
      deliveryNotes: string;
      pickLists: string;
    };
    capabilities: {
      receiveDeliveryNotes: string;
      receiveDeliveryNotesDescription: string;
      startGrnReceiving: string;
      startGrnReceivingDescription: string;
      confirmGrnReceiving: string;
      confirmGrnReceivingDescription: string;
      linkStockRequisitions: string;
      linkStockRequisitionsDescription: string;
      markLoadListInTransit: string;
      markLoadListInTransitDescription: string;
      markLoadListArrived: string;
      markLoadListArrivedDescription: string;
      viewAssignedPickLists: string;
      viewAssignedPickListsDescription: string;
      printBatchQr: string;
      printBatchQrDescription: string;
      viewCustomerSpecialPrices: string;
      viewCustomerSpecialPricesDescription: string;
      manageCustomerSpecialPrices: string;
      manageCustomerSpecialPricesDescription: string;
      manageWarehouseFloorMap: string;
      manageWarehouseFloorMapDescription: string;
    };
  };
  adminCreateRoleDialog: {
    title: string;
    description: string;
    roleName: string;
    roleNamePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    copyPermissionsFrom: string;
    selectRolePlaceholder: string;
    system: string;
    copySummary: string;
    creating: string;
    createRole: string;
    roleNameRequired: string;
    roleCreatedSuccess: string;
    roleCreatedWithCopySuccess: string;
    roleCreateError: string;
  };
  adminEditRoleDialog: {
    title: string;
    description: string;
    roleName: string;
    roleNamePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    updating: string;
    updateRole: string;
    roleNameRequired: string;
    roleUpdatedSuccess: string;
    roleUpdateError: string;
  };
  adminSettings: {
    layout: {
      backToSettings: string;
    };
    index: {
      title: string;
      subtitle: string;
      companyTitle: string;
      companyDescription: string;
      businessUnitTitle: string;
      businessUnitDescription: string;
      financialTitle: string;
      financialDescription: string;
      inventoryTitle: string;
      inventoryDescription: string;
      posTitle: string;
      posDescription: string;
      workflowTitle: string;
      workflowDescription: string;
      integrationTitle: string;
      integrationDescription: string;
      securityTitle: string;
      securityDescription: string;
    };
    pages: {
      errorTitle: string;
      yourBusinessUnit: string;
      noBusinessUnitSelectedTitle: string;
      noBusinessUnitSelectedDescription: string;
      companyTitle: string;
      companyDescription: string;
      companyLoadError: string;
      businessUnitTitle: string;
      businessUnitDescription: string;
      businessUnitLoadError: string;
      financialTitle: string;
      financialDescription: string;
      financialLoadError: string;
      inventoryTitle: string;
      inventoryDescription: string;
      inventoryLoadError: string;
      posTitle: string;
      posDescription: string;
      posLoadError: string;
      workflowTitle: string;
      workflowDescription: string;
      workflowLoadError: string;
      integrationTitle: string;
      integrationDescription: string;
      integrationLoadError: string;
      securityTitle: string;
      securityDescription: string;
      securityLoadError: string;
    };
    common: {
      saveChanges: string;
    };
    generatedCodePadding: {
      title: string;
      description: string;
      documentDigits: string;
      warehouseLocationDigits: string;
      example: string;
      changeWarning: string;
      save: string;
      confirmTitle: string;
      confirmDescription: string;
      digitChange: string;
      apply: string;
      applying: string;
      saveSuccess: string;
      saveError: string;
      invalidPadding: string;
    };
    companyForm: {
      saveSuccess: string;
      saveError: string;
      basicInformationTitle: string;
      basicInformationDescription: string;
      companyCode: string;
      companyCodePlaceholder: string;
      companyName: string;
      companyNamePlaceholder: string;
      legalName: string;
      legalNamePlaceholder: string;
      taxId: string;
      taxIdPlaceholder: string;
      contactInformationTitle: string;
      contactInformationDescription: string;
      email: string;
      emailPlaceholder: string;
      phone: string;
      phonePlaceholder: string;
      addressTitle: string;
      addressDescription: string;
      addressLine1: string;
      addressLine1Placeholder: string;
      addressLine2: string;
      addressLine2Placeholder: string;
      city: string;
      cityPlaceholder: string;
      state: string;
      statePlaceholder: string;
      postalCode: string;
      postalCodePlaceholder: string;
      country: string;
      countryPlaceholder: string;
      preferencesTitle: string;
      preferencesDescription: string;
      currencyCode: string;
      currencyCodePlaceholder: string;
      activeStatus: string;
      activeStatusDescription: string;
    };
    businessUnitForm: {
      saveSuccess: string;
      saveError: string;
      monday: string;
      tuesday: string;
      wednesday: string;
      thursday: string;
      friday: string;
      saturday: string;
      sunday: string;
      identityTitle: string;
      identityDescription: string;
      displayName: string;
      displayNamePlaceholder: string;
      displayNameDescription: string;
      shortCode: string;
      shortCodePlaceholder: string;
      shortCodeDescription: string;
      localContactTitle: string;
      localContactDescription: string;
      localEmail: string;
      localEmailPlaceholder: string;
      localPhone: string;
      localPhonePlaceholder: string;
      managerName: string;
      managerNamePlaceholder: string;
      physicalLocationTitle: string;
      physicalLocationDescription: string;
      addressLine1: string;
      addressLine1Placeholder: string;
      addressLine2: string;
      addressLine2Placeholder: string;
      city: string;
      cityPlaceholder: string;
      state: string;
      statePlaceholder: string;
      postalCode: string;
      postalCodePlaceholder: string;
      country: string;
      countryPlaceholder: string;
      operatingHoursTitle: string;
      operatingHoursDescription: string;
      openingTime: string;
      closingTime: string;
      daysOpen: string;
      timezone: string;
      timezonePlaceholder: string;
      timezoneDescription: string;
      timezoneInvalid: string;
      receiptCustomizationTitle: string;
      receiptCustomizationDescription: string;
      receiptHeader: string;
      receiptHeaderPlaceholder: string;
      receiptHeaderDescription: string;
      receiptFooter: string;
      receiptFooterPlaceholder: string;
      receiptFooterDescription: string;
    };
    financialForm: {
      saveSuccess: string;
      saveError: string;
      taxSettingsTitle: string;
      taxSettingsDescription: string;
      defaultTaxRate: string;
      defaultTaxRateDescription: string;
      autoCalculateTax: string;
      autoCalculateTaxDescription: string;
      paymentTermsTitle: string;
      paymentTermsDescription: string;
      defaultPaymentTerms: string;
      defaultPaymentTermsDescription: string;
      fiscalYearStart: string;
      fiscalYearStartPlaceholder: string;
      fiscalYearStartDescription: string;
      invoiceSettingsTitle: string;
      invoiceSettingsDescription: string;
      invoicePrefix: string;
      invoicePrefixPlaceholder: string;
      invoiceStartNumber: string;
      quoteSettingsTitle: string;
      quoteSettingsDescription: string;
      quotePrefix: string;
      quotePrefixPlaceholder: string;
      quoteStartNumber: string;
      creditNoteSettingsTitle: string;
      creditNoteSettingsDescription: string;
      creditNotePrefix: string;
      creditNotePrefixPlaceholder: string;
    };
    inventoryForm: {
      saveSuccess: string;
      saveError: string;
      unitSettingsTitle: string;
      unitSettingsDescription: string;
      defaultUnitOfMeasure: string;
      defaultUnitOfMeasurePlaceholder: string;
      defaultUnitOfMeasureDescription: string;
      stockThresholdTitle: string;
      stockThresholdDescription: string;
      lowStockThreshold: string;
      lowStockThresholdDescription: string;
      criticalStockThreshold: string;
      criticalStockThresholdDescription: string;
      valuationTitle: string;
      valuationDescription: string;
      valuationMethod: string;
      valuationMethodPlaceholder: string;
      valuationMethodDescription: string;
      defaultPricingTier: string;
      defaultPricingTierPlaceholder: string;
      defaultPricingTierDescription: string;
      allocationTitle: string;
      allocationDescription: string;
      autoAllocation: string;
      autoAllocationDescription: string;
      allowNegativeStock: string;
      allowNegativeStockDescription: string;
      pickingPolicyTitle: string;
      pickingPolicyDescription: string;
      pickingPolicy: string;
      pickingPolicyPlaceholder: string;
      pickingPolicyBatchOnly: string;
      pickingPolicyBatchAndWarehouse: string;
      pickingPolicyBatchAndRack: string;
      pickingPolicyHelp: string;
      stockRequisitionDocumentTitle: string;
      stockRequisitionDocumentDescription: string;
      showSrPdfUnitPrice: string;
      showSrPdfUnitPriceDescription: string;
      showSrPdfLineTotal: string;
      showSrPdfLineTotalDescription: string;
      showSrPdfTotalAmount: string;
      showSrPdfTotalAmountDescription: string;
      trackingTitle: string;
      trackingDescription: string;
      trackLotNumbers: string;
      trackLotNumbersDescription: string;
      trackSerialNumbers: string;
      trackSerialNumbersDescription: string;
      barcodeFormat: string;
      barcodeFormatPlaceholder: string;
      barcodeFormatDescription: string;
    };
    posForm: {
      saveSuccess: string;
      saveError: string;
      receiptSettingsTitle: string;
      receiptSettingsDescription: string;
      receiptHeader: string;
      receiptHeaderPlaceholder: string;
      receiptHeaderDescription: string;
      receiptFooter: string;
      receiptFooterPlaceholder: string;
      receiptFooterDescription: string;
      showLogoOnReceipt: string;
      showLogoOnReceiptDescription: string;
      autoPrintReceipt: string;
      autoPrintReceiptDescription: string;
      discountSettingsTitle: string;
      discountSettingsDescription: string;
      allowDiscounts: string;
      allowDiscountsDescription: string;
      maximumDiscount: string;
      maximumDiscountDescription: string;
      managerApprovalThreshold: string;
      managerApprovalThresholdDescription: string;
      paymentSettingsTitle: string;
      paymentSettingsDescription: string;
      cashDrawerEnabled: string;
      cashDrawerEnabledDescription: string;
      defaultPaymentMethod: string;
      defaultPaymentMethodPlaceholder: string;
      defaultPaymentMethodDescription: string;
    };
    integrationForm: {
      saveSuccess: string;
      saveError: string;
      apiSettingsTitle: string;
      apiSettingsDescription: string;
      enableApi: string;
      enableApiDescription: string;
      webhookSettingsTitle: string;
      webhookSettingsDescription: string;
      webhookUrl: string;
      webhookUrlPlaceholder: string;
      webhookUrlDescription: string;
      webhookSecret: string;
      webhookSecretPlaceholder: string;
      webhookSecretDescription: string;
      accountingIntegrationTitle: string;
      accountingIntegrationDescription: string;
      accountingSoftware: string;
      accountingSoftwarePlaceholder: string;
      accountingSoftwareDescription: string;
      enableSync: string;
      enableSyncDescription: string;
      ecommerceIntegrationTitle: string;
      ecommerceIntegrationDescription: string;
      ecommercePlatform: string;
      ecommercePlatformPlaceholder: string;
      ecommercePlatformDescription: string;
    };
    securityForm: {
      saveSuccess: string;
      saveError: string;
      sessionSettingsTitle: string;
      sessionSettingsDescription: string;
      sessionTimeout: string;
      sessionTimeoutDescription: string;
      passwordPolicyTitle: string;
      passwordPolicyDescription: string;
      minimumPasswordLength: string;
      minimumPasswordLengthDescription: string;
      requireUppercase: string;
      requireUppercaseDescription: string;
      requireLowercase: string;
      requireLowercaseDescription: string;
      requireNumbers: string;
      requireNumbersDescription: string;
      requireSpecialCharacters: string;
      requireSpecialCharactersDescription: string;
      authenticationSettingsTitle: string;
      authenticationSettingsDescription: string;
      requireMfa: string;
      requireMfaDescription: string;
      loginSecurityTitle: string;
      loginSecurityDescription: string;
      maxLoginAttempts: string;
      maxLoginAttemptsDescription: string;
      lockoutDuration: string;
      lockoutDurationDescription: string;
      passwordExpiryTitle: string;
      passwordExpiryDescription: string;
      passwordExpiryDays: string;
      passwordExpiryDaysDescription: string;
    };
    workflowForm: {
      saveSuccess: string;
      saveError: string;
      purchaseOrderApprovalTitle: string;
      purchaseOrderApprovalDescription: string;
      requireApproval: string;
      purchaseOrderRequireApprovalDescription: string;
      approvalThreshold: string;
      purchaseOrderApprovalThresholdDescription: string;
      autoApproveBelow: string;
      autoApproveBelowDescription: string;
      stockRequestApprovalTitle: string;
      stockRequestApprovalDescription: string;
      stockRequestRequireApprovalDescription: string;
      stockRequestApprovalThresholdDescription: string;
      deliveryNoteApprovalTitle: string;
      deliveryNoteApprovalDescription: string;
      deliveryNoteRequireApprovalDescription: string;
      notificationSettingsTitle: string;
      notificationSettingsDescription: string;
      sendEmailNotifications: string;
      sendEmailNotificationsDescription: string;
      notificationEmail: string;
      notificationEmailPlaceholder: string;
      notificationEmailDescription: string;
    };
  };
  salesPage: {
    title: string;
    subtitle: string;
    totalCustomers: string;
    totalCustomersDescription: string;
    totalRevenue: string;
    totalRevenueDescription: string;
    outstandingCredit: string;
    outstandingCreditDescription: string;
    pendingOrders: string;
    pendingOrdersDescription: string;
    quickAccess: string;
    pointOfSale: string;
    pointOfSaleDescription: string;
    customers: string;
    customersDescription: string;
    quotations: string;
    quotationsDescription: string;
    salesOrders: string;
    salesOrdersDescription: string;
    invoices: string;
    invoicesDescription: string;
    goTo: string;
  };
  customersPage: {
    title: string;
    subtitle: string;
    createCustomer: string;
    searchPlaceholder: string;
    typePlaceholder: string;
    allTypes: string;
    customer: string;
    contact: string;
    location: string;
    creditLimit: string;
    balance: string;
    typeCompany: string;
    typeGovernment: string;
    typeIndividual: string;
    loadError: string;
    empty: string;
    deleteTitle: string;
    deleteDescription: string;
    deleteDescriptionWithName: string;
    deleteSuccess: string;
    deleteError: string;
  };
  customerSpecialPrices: {
    tab: string;
    title: string;
    description: string;
    addPrice: string;
    searchPlaceholder: string;
    allStatuses: string;
    item: string;
    tier: string;
    specialPrice: string;
    effectivePeriod: string;
    status: string;
    active: string;
    inactive: string;
    noEndDate: string;
    emptyTitle: string;
    emptyDescription: string;
    loadError: string;
    createTitle: string;
    editTitle: string;
    createDescription: string;
    editDescription: string;
    selectItem: string;
    searchItems: string;
    noItems: string;
    selectTier: string;
    price: string;
    currency: string;
    effectiveFrom: string;
    effectiveTo: string;
    activePrice: string;
    itemRequired: string;
    tierRequired: string;
    priceRequired: string;
    priceMinimum: string;
    effectiveFromRequired: string;
    invalidDateRange: string;
    standardPrice: string;
    createSuccess: string;
    updateSuccess: string;
    saveError: string;
    deleteTitle: string;
    deleteDescription: string;
    deleteSuccess: string;
    deleteError: string;
    saving: string;
  };
  customerForm: {
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    generalTab: string;
    billingTab: string;
    shippingTab: string;
    paymentTab: string;
    termsTab: string;
    customerCode: string;
    customerCodePlaceholder: string;
    customerType: string;
    selectType: string;
    typeIndividual: string;
    typeCompany: string;
    typeGovernment: string;
    customerName: string;
    customerNamePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    mobile: string;
    mobilePlaceholder: string;
    website: string;
    websitePlaceholder: string;
    taxId: string;
    taxIdPlaceholder: string;
    contactPersonOptional: string;
    name: string;
    contactNamePlaceholder: string;
    contactEmailPlaceholder: string;
    contactPhonePlaceholder: string;
    address: string;
    addressPlaceholder: string;
    city: string;
    cityPlaceholder: string;
    state: string;
    statePlaceholder: string;
    postalCode: string;
    postalCodePlaceholder: string;
    country: string;
    selectCountry: string;
    sameAsBilling: string;
    paymentTerms: string;
    selectPaymentTerms: string;
    paymentCash: string;
    paymentDueOnReceipt: string;
    paymentNet30: string;
    paymentNet60: string;
    paymentNet90: string;
    paymentCod: string;
    creditLimit: string;
    creditLimitPlaceholder: string;
    notes: string;
    notesPlaceholder: string;
    activeCustomer: string;
    missingCompany: string;
    createSuccess: string;
    updateSuccess: string;
    createError: string;
    updateError: string;
    saving: string;
    updateCustomer: string;
    createCustomer: string;
  };
  customerValidation: {
    customerCodeRequired: string;
    customerCodeFormat: string;
    customerNameRequired: string;
    invalidEmail: string;
    phoneRequired: string;
    billingAddressRequired: string;
    billingCityRequired: string;
    billingStateRequired: string;
    billingPostalCodeRequired: string;
    billingCountryRequired: string;
    shippingAddressRequired: string;
    shippingCityRequired: string;
    shippingStateRequired: string;
    shippingPostalCodeRequired: string;
    shippingCountryRequired: string;
    creditLimitMin: string;
  };
  employeesPage: {
    title: string;
    subtitle: string;
    addEmployee: string;
    totalEmployees: string;
    activeEmployees: string;
    avgCommissionRate: string;
    avgCommissionRateDescription: string;
    territoriesCovered: string;
    territoriesCoveredDescription: string;
    employees: string;
    employeesDescription: string;
    searchPlaceholder: string;
    firstName: string;
    lastName: string;
    role: string;
    commissionRate: string;
    territories: string;
    noEmployeesFound: string;
    noTerritories: string;
    moreCount: string;
    manageTerritories: string;
    showingEmployees: string;
    previous: string;
    next: string;
    pageOf: string;
    salesAgent: string;
    salesManager: string;
    territoryManager: string;
  };
  employeeForm: {
    createTitle: string;
    editTitle: string;
    createDescription: string;
    editDescription: string;
    employeeCode: string;
    employeeCodePlaceholder: string;
    role: string;
    selectRole: string;
    firstName: string;
    firstNamePlaceholder: string;
    lastName: string;
    lastNamePlaceholder: string;
    email: string;
    emailPlaceholder: string;
    phone: string;
    phonePlaceholder: string;
    commissionRate: string;
    commissionRatePlaceholder: string;
    commissionRateDescription: string;
    activeStatus: string;
    activeStatusDescription: string;
    creatingSuccess: string;
    updatingSuccess: string;
    saveError: string;
    createAction: string;
    saveChanges: string;
    creating: string;
    employeeCodeRequired: string;
    firstNameRequired: string;
    lastNameRequired: string;
    invalidEmail: string;
    commissionRateRange: string;
  };
  territoryManagementDialog: {
    title: string;
    description: string;
    assignedTerritories: string;
    addTerritory: string;
    noTerritories: string;
    noTerritoriesDescription: string;
    primary: string;
    removePrimary: string;
    setAsPrimary: string;
    city: string;
    selectCity: string;
    regionState: string;
    selectRegion: string;
    primaryTerritory: string;
    primaryTerritoryDescription: string;
    territoryAssignedSuccess: string;
    territoryAssignError: string;
    territoryRemovedSuccess: string;
    territoryRemoveError: string;
    territoryPrimaryAdded: string;
    territoryPrimaryRemoved: string;
    territoryPrimaryError: string;
    cityRequired: string;
    regionStateRequired: string;
  };
  salesOrdersPage: {
    title: string;
    subtitle: string;
    createOrder: string;
    searchPlaceholder: string;
    orderNumber: string;
    customer: string;
    orderDate: string;
    expectedDelivery: string;
    amount: string;
    loadError: string;
    empty: string;
    fromQuotation: string;
    overdue: string;
    itemsCount: string;
    confirm: string;
    invoice: string;
    createJobOrder: string;
    viewJobOrder: string;
    moreActions: string;
    cancelOrder: string;
    cancelTitle: string;
    cancelDescription: string;
    cancelling: string;
    confirmCancel: string;
    selectWarehouseTitle: string;
    selectWarehouseDescription: string;
    reservedWarehouseTitle: string;
    reservedWarehouseDescription: string;
    selectConfirmationWarehouseDescription: string;
    selectWarehouse: string;
    selectLocationOptional: string;
    selectWarehouseFirst: string;
    converting: string;
    confirming: string;
    creatingJobOrder: string;
    createInvoice: string;
    invoiceCreated: string;
    invoiceCreateFailed: string;
    draft: string;
    confirmed: string;
    inProgress: string;
    shipped: string;
    delivered: string;
    invoiced: string;
    cancelled: string;
  };
  salesOrderForm: {
    customerRequired: string;
    orderDateRequired: string;
    expectedDeliveryDateRequired: string;
    addLineItemRequired: string;
    createdSuccess: string;
    updatedSuccess: string;
    saveFailed: string;
    saveValidationFailed: string;
    saveForbidden: string;
    saveNotFound: string;
    saveNotEditable: string;
    saveCustomerInvalid: string;
    saveQuotationLineInvalid: string;
    saveQuotationFrameInvalid: string;
    saveFrameSourceRequired: string;
    saveFrameSizeInvalid: string;
    saveFrameQuantityExceedsRemaining: string;
    saveFrameQuantityMismatch: string;
    back: string;
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    generalTab: string;
    lineItemsTab: string;
    shippingTab: string;
    termsTab: string;
    customer: string;
    searchCustomer: string;
    customerSearchPlaceholder: string;
    noCustomerFound: string;
    orderDate: string;
    expectedDelivery: string;
    lineItemsTitle: string;
    lineItemsDescription: string;
    addItem: string;
    addFromQuotation: string;
    addInventoryItem: string;
    fromQuotation: string;
    quotationPickerTitle: string;
    quotationPickerDescription: string;
    quotationPickerSearch: string;
    quotationPickerEmpty: string;
    previous: string;
    pageNumber: string;
    next: string;
    noItems: string;
    noItemsDescription: string;
    inventoryWarning: string;
    qty: string;
    unit: string;
    price: string;
    discountPct: string;
    taxPct: string;
    totals: string;
    subtotal: string;
    discount: string;
    tax: string;
    total: string;
    address: string;
    addressPlaceholder: string;
    city: string;
    cityPlaceholder: string;
    stateProvince: string;
    statePlaceholder: string;
    postalCode: string;
    postalCodePlaceholder: string;
    country: string;
    countryPlaceholder: string;
    paymentTerms: string;
    internalNotes: string;
    saving: string;
    updateOrder: string;
    createOrder: string;
  };
  salesOrderLineItemDialog: {
    quotationPricingUnavailable: string;
    itemRequired: string;
    uomRequired: string;
    quantityRequired: string;
    unitPriceRequired: string;
    sizeQuantityExceedsRemaining: string;
    quantityExceedsRemaining: string;
    quotationTitle: string;
    quotationDescription: string;
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    searchItem: string;
    itemSearchPlaceholder: string;
    noItemFound: string;
    description: string;
    orderQuantity: string;
    quantity: string;
    unit: string;
    inventoryWarning: string;
    pricingTier: string;
    selectPricingTier: string;
    unitPrice: string;
    lineTotal: string;
    discountRate: string;
    taxRate: string;
    updateItem: string;
    addItem: string;
    fromQuotation: string;
    sizeColumn: string;
    quotedRemainingColumn: string;
    orderQuantityColumn: string;
    amountColumn: string;
    quotedOverRemaining: string;
    framesOrdered: string;
    subtotal: string;
    discountFigure: string;
    taxFigure: string;
    remainingOnQuotation: string;
    componentCount: string;
  };
  salesOrderViewDialog: {
    title: string;
    description: string;
    customerInformation: string;
    name: string;
    email: string;
    quotation: string;
    orderDetails: string;
    orderDate: string;
    expectedDelivery: string;
    deliveryAddress: string;
    lineItems: string;
    itemDescription: string;
    production: string;
    notRequired: string;
    quantity: string;
    fulfilled: string;
    unit: string;
    unitPrice: string;
    discount: string;
    tax: string;
    total: string;
    subtotal: string;
    totalAmount: string;
    paymentSummary: string;
    totalInvoiced: string;
    totalPaid: string;
    balanceDue: string;
    payments: string;
    invoiceTotalSummary: string;
    ref: string;
    termsConditions: string;
    notes: string;
    generatingPdf: string;
    downloadPdf: string;
    preparingPrint: string;
    printOrder: string;
    draft: string;
    confirmed: string;
    inProgress: string;
    shipped: string;
    delivered: string;
    invoiced: string;
    cancelled: string;
    sent: string;
    partiallyPaid: string;
    paid: string;
    overdue: string;
  };
  quotationsPage: {
    title: string;
    subtitle: string;
    createQuotation: string;
    searchPlaceholder: string;
    quotationNumber: string;
    date: string;
    validUntil: string;
    amount: string;
    loadError: string;
    empty: string;
    expiringSoon: string;
    itemsCount: string;
    createSalesOrder: string;
    changeStatus: string;
    markAsSent: string;
    markAsAccepted: string;
    markAsRejected: string;
    convertToOrder: string;
    converted: string;
    convertTitle: string;
    convertDescription: string;
    convertWillLabel: string;
    convertBulletCreateOrder: string;
    convertBulletCopyItems: string;
    convertBulletStatus: string;
    convertBulletLink: string;
    convertDraftHint: string;
    converting: string;
    convertAction: string;
    convertSuccess: string;
    convertNotFound: string;
    convertNotAccepted: string;
    convertAlreadyOrdered: string;
    convertWrongBusinessUnit: string;
    convertChanged: string;
    convertForbidden: string;
    convertFailed: string;
    draft: string;
    sent: string;
    accepted: string;
    partiallyOrdered: string;
    rejected: string;
    expired: string;
    ordered: string;
  };
  quotationForm: {
    frameServiceItemMissing: string;
    chopJoinLine: string;
    framingLine: string;
    customerRequired: string;
    quotationDateRequired: string;
    validUntilRequired: string;
    addLineItemRequired: string;
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    loadError: string;
    notEditable: string;
    updated: string;
    updatedAndReturnedToDraft: string;
    created: string;
    saveError: string;
    generalTab: string;
    lineItemsTab: string;
    termsTab: string;
    customer: string;
    selectCustomer: string;
    quotationDate: string;
    validUntil: string;
    dateReceived: string;
    dueDate: string;
    paymentTerms: string;
    paymentTerm: {
      cash: string;
      due_on_receipt: string;
      net_30: string;
      net_60: string;
      net_90: string;
      cod: string;
    };
    lineItemsTitle: string;
    lineItemsDescription: string;
    lineTypeRawMaterial: string;
    lineTypeRawMaterialHint: string;
    lineTypeChopJoin: string;
    lineTypeChopJoinHint: string;
    lineTypeFraming: string;
    lineTypeFramingHint: string;
    addItem: string;
    noItems: string;
    noItemsDescription: string;
    qty: string;
    unit: string;
    price: string;
    discountPct: string;
    taxPct: string;
    totals: string;
    subtotal: string;
    discount: string;
    tax: string;
    total: string;
    termsConditions: string;
    internalNotes: string;
    saving: string;
    updateQuotation: string;
    createQuotation: string;
  };
  quotationLineItemDialog: {
    basicInformation: string;
    pricingAndTotals: string;
    orderSummary: string;
    itemRequired: string;
    quantityRequired: string;
    unitPriceRequired: string;
    uomRequired: string;
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    item: string;
    searchItem: string;
    itemSearchPlaceholder: string;
    noItemFound: string;
    inventoryWarning: string;
    description: string;
    quantity: string;
    pricingTier: string;
    selectPricingTier: string;
    unitPrice: string;
    discountRate: string;
    taxRate: string;
    subtotal: string;
    discount: string;
    tax: string;
    lineTotal: string;
    updateItem: string;
    addItem: string;
  };
  frameJobOrderToasts: {
    created: string;
    createFailed: string;
    createdMultiple: string;
    framing: string;
    chopJoin: string;
  };
  frameComponentsDialog: {
    sectionTitle: {
      matting: string;
      glazing: string;
      backing: string;
    };
    backingType: {
      mdf: string;
      plywood: string;
      sintra: string;
      foam: string;
    };
    board: string;
    fittingHardware: string;
    glazingType: {
      clear: string;
      double: string;
      acrylic: string;
      non_glare: string;
      octagon: string;
    };
    sheetsFixed: string;
    thickness: string;
    title: string;
    subtitle: string;
    backingAndFitting: string;
    applyToFrame: string;
    topOpening: string;
    mattingAmount: string;
    glazingAmount: string;
    backingAndFittingAmount: string;
    allBoardsClear: string;
  };
  quotationAcceptance: {
    title: string;
    lede: string;
    thisQuotation: string;
    acceptedBy: string;
    acceptedByPlaceholder: string;
    channel: string;
    channelPlaceholder: string;
    channels: {
      messenger: string;
      viber: string;
      sms: string;
      email: string;
      phone: string;
      in_person: string;
      other: string;
    };
    waiver: string;
    waiverHint: string;
    addFiles: string;
    uploading: string;
    removeFile: string;
    tooLarge: string;
    uploadFailed: string;
    cancel: string;
    confirm: string;
    confirming: string;
  };
  frameSizesDialog: {
    sizes: string;
    addSize: string;
    noSizes: string;
    ghostDimensions: string;
    configureSize: string;
    removeSize: string;
    lineTotal: string;
    discountAmount: string;
    beforeDiscount: string;
    sizeCount: string;
    previewPending: string;
  };
  frameAttachments: {
    title: string;
    lede: string;
    empty: string;
    addFiles: string;
    uploading: string;
    accepted: string;
    remove: string;
    download: string;
    previewFile: string;
    close: string;
    cancel: string;
    apply: string;
    tooLarge: string;
    uploadFailed: string;
    previewUnavailable: string;
    cannotEmbed: string;
    position: string;
    rowLabel: string;
    rowEmpty: string;
    rowCount: string;
    configure: string;
  };
  framingDocuments: {
    artworkSize: string;
    matSize: string;
    generatedDocument: string;
    live: string;
    requisition: string;
    cutList: string;
    instructions: string;
    itemsReceived: string;
    itemsReceivedHeading: string;
    wholeJob: string;
    itemsReceivedHint: string;
    attachments: string;
    requisitionTitle: string;
    shopLine: string;
    customer: string;
    address: string;
    noAddress: string;
    autoGenerated: string;
    print: string;
    printing: string;
    downloadPdf: string;
    preparing: string;
    popupBlocked: string;
    documentActionFailed: string;
    transactionNo: string;
    actualQty: string;
    qty: string;
    unit: string;
    articleDescription: string;
    totalCuts: string;
    totalSales: string;
    preparedBy: string;
    receivedBy: string;
    cutListTitle: string;
    material: string;
    spec: string;
    perCut: string;
    total: string;
    allClear: string;
  };
  quotationViewDialog: {
    title: string;
    description: string;
    previewTitle: string;
    previewDescription: string;
    previewUnavailable: string;
    previewFrameTitle: string;
    customerInformation: string;
    name: string;
    email: string;
    salesOrder: string;
    quotationDetails: string;
    quotationDate: string;
    validUntil: string;
    paymentTerms: string;
    acceptedBy: string;
    billingAddress: string;
    lineItems: string;
    item: string;
    qty: string;
    descriptionColumn: string;
    quantity: string;
    fulfilled: string;
    unit: string;
    unitPrice: string;
    discountRate: string;
    amount: string;
    discount: string;
    tax: string;
    total: string;
    subtotal: string;
    totalAmount: string;
    termsConditions: string;
    notes: string;
    printPreview: string;
    edit: string;
    close: string;
    draft: string;
    sent: string;
    accepted: string;
    partiallyOrdered: string;
    rejected: string;
    expired: string;
    ordered: string;
    lineDetails: string;
    showLineDetails: string;
    hideLineDetails: string;
    noLineItems: string;
  };
  invoicesPage: {
    title: string;
    subtitle: string;
    createInvoice: string;
    searchPlaceholder: string;
    statusPlaceholder: string;
    allStatus: string;
    invoiceNumber: string;
    customer: string;
    invoiceDate: string;
    dueDate: string;
    amount: string;
    paid: string;
    due: string;
    status: string;
    actions: string;
    loadError: string;
    empty: string;
    fromSalesOrder: string;
    overdue: string;
    itemsCount: string;
    view: string;
    printInvoice: string;
    edit: string;
    sendToCustomer: string;
    deleteInvoice: string;
    recordPayment: string;
    cancelInvoice: string;
    sendTitle: string;
    sendDescription: string;
    sendDescriptionBody: string;
    sending: string;
    sendAction: string;
    cancel: string;
    cancelTitle: string;
    cancelDescription: string;
    cancelling: string;
    cancelAction: string;
    deleteTitle: string;
    deleteDescription: string;
    deleteLinkedSalesOrderNotice: string;
    deleting: string;
    deleteAction: string;
    draft: string;
    sent: string;
    paidStatus: string;
    partiallyPaid: string;
    overdueStatus: string;
    cancelledStatus: string;
    sendSuccess: string;
    sendError: string;
    cancelSuccess: string;
    cancelError: string;
    deleteSuccess: string;
    deleteError: string;
  };
  invoiceForm: {
    customerRequired: string;
    invoiceDateRequired: string;
    dueDateRequired: string;
    dueDateAfterInvoiceDate: string;
    addLineItemRequired: string;
    missingCustomerDetails: string;
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    generalTab: string;
    lineItemsTab: string;
    termsTab: string;
    customer: string;
    selectCustomer: string;
    warehouseOptional: string;
    selectWarehouse: string;
    none: string;
    warehouseHelp: string;
    location: string;
    selectLocation: string;
    selectWarehouseFirst: string;
    invoiceDate: string;
    dueDate: string;
    lineItemsTitle: string;
    lineItemsDescription: string;
    addItem: string;
    noItems: string;
    noItemsDescription: string;
    item: string;
    qty: string;
    unit: string;
    price: string;
    actions: string;
    discountPct: string;
    taxPct: string;
    totals: string;
    subtotal: string;
    discount: string;
    tax: string;
    total: string;
    termsConditions: string;
    internalNotes: string;
    cancel: string;
    saving: string;
    updateInvoice: string;
    createInvoice: string;
    createSuccess: string;
    createError: string;
    updateSuccess: string;
    updateError: string;
  };
  invoiceLineItemDialog: {
    itemRequired: string;
    itemCodeRequired: string;
    itemNameRequired: string;
    quantityRequired: string;
    unitPriceRequired: string;
    discountMin: string;
    discountMax: string;
    taxMin: string;
    taxMax: string;
    uomRequired: string;
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    item: string;
    selectItem: string;
    description: string;
    quantity: string;
    pricingTier: string;
    selectPricingTier: string;
    unitPrice: string;
    discountRate: string;
    taxRate: string;
    subtotal: string;
    discount: string;
    tax: string;
    lineTotal: string;
    cancel: string;
    updateItem: string;
    addItem: string;
  };
  invoiceViewDialog: {
    title: string;
    description: string;
    customerInformation: string;
    name: string;
    email: string;
    salesOrder: string;
    invoiceDetails: string;
    invoiceDate: string;
    dueDate: string;
    warehouse: string;
    location: string;
    paymentTerms: string;
    defaultPaymentTerms: string;
    billingAddress: string;
    lineItems: string;
    itemDescription: string;
    lineDetailsLoading: string;
    lineDetailsLoadError: string;
    retry: string;
    quantity: string;
    unit: string;
    unitPrice: string;
    discount: string;
    tax: string;
    total: string;
    subtotal: string;
    totalAmount: string;
    amountPaid: string;
    amountDue: string;
    paymentHistory: string;
    date: string;
    paymentNumber: string;
    method: string;
    balanceRemaining: string;
    reference: string;
    termsConditions: string;
    notes: string;
    generatingPdf: string;
    downloadPdf: string;
    preparingPrint: string;
    printInvoice: string;
    notAvailable: string;
    draft: string;
    sent: string;
    paidStatus: string;
    partiallyPaid: string;
    overdue: string;
    cancelled: string;
  };
  recordPaymentDialog: {
    invoiceIdRequired: string;
    amountRequired: string;
    paymentDateRequired: string;
    paymentMethodRequired: string;
    title: string;
    description: string;
    totalAmount: string;
    amountPaid: string;
    amountDue: string;
    paymentAmount: string;
    paymentDate: string;
    paymentMethod: string;
    selectPaymentMethod: string;
    bankTransfer: string;
    check: string;
    cash: string;
    creditCard: string;
    wireTransfer: string;
    other: string;
    referenceNumber: string;
    referencePlaceholder: string;
    notes: string;
    notesPlaceholder: string;
    cancel: string;
    recording: string;
    recordPayment: string;
    recordSuccess: string;
    recordError: string;
  };
  posPage: {
    title: string;
    subtitle: string;
    warehouseRequired: string;
    searchAndAddItems: string;
    searchItems: string;
    noItemsFound: string;
    outOfStock: string;
    lowStock: string;
    stockLabel: string;
    clear: string;
    itemNumber: string;
    item: string;
    unit: string;
    pricingTier: string;
    selectPricingTier: string;
    price: string;
    qty: string;
    discount: string;
    total: string;
    noItemsInCart: string;
    noItemsInCartDescription: string;
    customer: string;
    walkInCustomer: string;
    searchPlaceholder: string;
    noCustomersFound: string;
    billSummary: string;
    items: string;
    subtotal: string;
    vat: string;
    proceedToPayment: string;
    paymentMethod: string;
    cash: string;
    card: string;
    gcash: string;
    maya: string;
    amountReceived: string;
    change: string;
    cancel: string;
    completeSale: string;
    transactionSuccess: string;
    transactionError: string;
    outOfStockError: string;
    outOfStockDescription: string;
    insufficientStockError: string;
    insufficientStockDescription: string;
    checkoutStockError: string;
  };
  posTransactionsPage: {
    title: string;
    subtitle: string;
    totalTransactions: string;
    completed: string;
    voided: string;
    totalSales: string;
    searchPlaceholder: string;
    statusPlaceholder: string;
    allStatus: string;
    allCashiers: string;
    clearFilters: string;
    transactionNumber: string;
    dateTime: string;
    customer: string;
    cashier: string;
    items: string;
    amount: string;
    status: string;
    actions: string;
    loading: string;
    emptyFiltered: string;
    empty: string;
    walkInCustomer: string;
    itemsCount: string;
    print: string;
    moreActions: string;
    printReceipt: string;
    voidTransaction: string;
    adminPinTitle: string;
    adminPinDescription: string;
    cancel: string;
    voidTitle: string;
    voidDescription: string;
    voidAction: string;
    voidSuccess: string;
    voidError: string;
    completedStatus: string;
    voidedStatus: string;
  };
  adminPinDialog: {
    defaultTitle: string;
    defaultDescription: string;
    pinRequired: string;
    invalidPin: string;
    verifyFailed: string;
    pinLabel: string;
    pinPlaceholder: string;
    cancel: string;
    verifying: string;
    verify: string;
  };
  receiptPanel: {
    title: string;
    print: string;
    download: string;
    generating: string;
    failed: string;
    previewTitle: string;
  };
  posTransactionDetailsDialog: {
    title: string;
    transactionInformation: string;
    customerInformation: string;
    printReceipt: string;
    transactionNumber: string;
    dateTime: string;
    cashier: string;
    customer: string;
    walkInCustomer: string;
    status: string;
    items: string;
    item: string;
    quantity: string;
    unitPrice: string;
    discount: string;
    total: string;
    subtotal: string;
    tax: string;
    totalAmount: string;
    payment: string;
    amountPaid: string;
    change: string;
    notes: string;
    completed: string;
    voided: string;
    notAvailable: string;
    close: string;
  };
  itemsPage: {
    refreshing: string;
    title: string;
    subtitle: string;
    export: string;
    exportCsv: string;
    exportXlsx: string;
    exportPdf: string;
    createItem: string;
    totalItems: string;
    totalItemsDescription: string;
    totalAvailableValue: string;
    totalAvailableValueDescription: string;
    lowStock: string;
    lowStockDescription: string;
    outOfStock: string;
    outOfStockDescription: string;
    searchPlaceholder: string;
    categoryPlaceholder: string;
    allCategories: string;
    image: string;
    itemCode: string;
    supplierCode: string;
    itemName: string;
    category: string;
    uom: string;
    onHand: string;
    allocated: string;
    putawayQty: string;
    inTransitCompany: string;
    openInTransit: string;
    inTransitScope: string;
    buInventory: string;
    available: string;
    normal: string;
    overstock: string;
    inactive: string;
    unknown: string;
    purchasePrice: string;
    listPrice: string;
    errorLoadingTitle: string;
    unauthorizedMessage: string;
    loadErrorMessage: string;
    retry: string;
    empty: string;
    filteredEmpty: string;
    activateTitle: string;
    activateDescription: string;
    activateSuccess: string;
    deactivateTitle: string;
    deactivateDescription: string;
    deactivateSuccess: string;
    savingActivation: string;
    activationInvalidRequest: string;
    activationUnauthorized: string;
    activationForbidden: string;
    activationNotFound: string;
    activationFailed: string;
    noDataToExport: string;
    exportSuccess: string;
    exporting: string;
    exportError: string;
    exportTooLarge: string;
    editAriaLabel: string;
    moreActions: string;
    filters: string;
    warehouse: string;
    clearAllFilters: string;
  };
  itemQuantityComposition: {
    openOnHand: string;
    openAvailable: string;
    onHandTitle: string;
    availableTitle: string;
    totalOnHand: string;
    totalAvailable: string;
    reconciliation: string;
    reconciliationWithPutaway: string;
    locationOrBatch: string;
    warehouseTotal: string;
    locationSubtotal: string;
    qty: string;
    qtyWithUnit: string;
    receivedDate: string;
    expirationDate: string;
    unassignedLocation: string;
    unnamedLocation: string;
    pendingPutaway: string;
    pendingPutawayHint: string;
    warehouseReservation: string;
    warehouseReservationHint: string;
    reservedOnRow: string;
    expired: string;
    expiresToday: string;
    expiresInDays: string;
    receivedOn: string;
    expiresOn: string;
    subtotalsNote: string;
    noBatch: string;
    empty: string;
    loadError: string;
    balanceMismatch: string;
  };
  stockInTransitPage: {
    title: string;
    subtitle: string;
    summaryLabel: string;
    itemCount: string;
    loadListCount: string;
    lateLoadListCount: string;
    itemListLabel: string;
    itemSearchLabel: string;
    itemSearchPlaceholder: string;
    loadMore: string;
    loadingMore: string;
    selectedItemDetails: string;
    inTransitOnLoadLists: string;
    inTransitLoadListCount: string;
    baseUnits: string;
    quantityWithUnit: string;
    unitWithConversion: string;
    baseQuantityInParentheses: string;
    arrivalMix: string;
    late: string;
    next7Days: string;
    days8To14: string;
    later: string;
    noEta: string;
    arrivalTimeline: string;
    notScheduled: string;
    daysLate: string;
    today: string;
    inDays: string;
    nextArrival: string;
    containerCount: string;
    shipmentCount: string;
    sameDateShipments: string;
    destinationQuantity: string;
    supplierToDestination: string;
    shipmentDetails: string;
    noContainer: string;
    noLiner: string;
    notAvailable: string;
    emptyTitle: string;
    emptyDescription: string;
    noMatchingItems: string;
    tryAnotherItemSearch: string;
    loadErrorTitle: string;
    retry: string;
  };
  itemLedger: {
    title: string;
    description: string;
    filters: string;
    item: string;
    warehouse: string;
    startDate: string;
    endDate: string;
    movementType: string;
    allMovements: string;
    stockIn: string;
    stockOut: string;
    stockInShort: string;
    stockOutShort: string;
    transfer: string;
    adjustment: string;
    openingBalance: string;
    totalIn: string;
    totalOut: string;
    closingBalance: string;
    stockReceived: string;
    stockIssued: string;
    currentStock: string;
    selectWarehouseTitle: string;
    selectWarehouseDescription: string;
    date: string;
    dateAndTime: string;
    voucher: string;
    type: string;
    transactionQuantity: string;
    stockEffect: string;
    internalTransfer: string;
    balance: string;
    rate: string;
    value: string;
    loadError: string;
    emptyTitle: string;
    emptyDescription: string;
    selectFiltersTitle: string;
    selectFiltersDescription: string;
  };
  inventoryReservationsPage: {
    title: string;
    description: string;
    searchLabel: string;
    searchPlaceholder: string;
    warehouseFilter: string;
    allWarehouses: string;
    sourceTypeFilter: string;
    allSourceTypes: string;
    sourceDeliveryNote: string;
    sourceSalesOrder: string;
    sourceTransformation: string;
    sourceFrameJobOrder: string;
    statusFilter: string;
    allStatuses: string;
    sortBy: string;
    sortOrder: string;
    descending: string;
    ascending: string;
    source: string;
    item: string;
    warehouse: string;
    committed: string;
    physicallyAllocated: string;
    consumed: string;
    released: string;
    statusLabel: string;
    updated: string;
    allocationDetails: string;
    showAllocations: string;
    hideAllocations: string;
    allocationOwner: string;
    allocationOwnerPickList: string;
    allocationOwnerTransformation: string;
    batch: string;
    location: string;
    allocated: string;
    allocationsLoadError: string;
    retry: string;
    noAllocations: string;
    loadErrorTitle: string;
    loadErrorDescription: string;
    emptyTitle: string;
    emptyDescription: string;
    refreshing: string;
    status: {
      active: string;
      partial: string;
      consumed: string;
      released: string;
      transferred: string;
      closed: string;
    };
  };
  inventoryItemPage: {
    rawMaterial: string;
    finishedGood: string;
    asset: string;
    service: string;
    loadingTitle: string;
    loadingDescription: string;
    errorLoadingTitle: string;
    itemNotFound: string;
    itemDetails: string;
    editItem: string;
    addItemDetails: string;
    createNewItem: string;
    itemDetailsDescription: string;
    editItemDescription: string;
    addItemDetailsDescription: string;
    createNewItemDescription: string;
    createPageDescription: string;
    updatePageDescription: string;
    generalTab: string;
    overviewTab: string;
    pricesTab: string;
    unitOptionsTab: string;
    ledgerTab: string;
    locationsTab: string;
    basicInformation: string;
    itemCodeLabel: string;
    supplierCodeLabel: string;
    sopLabel: string;
    itemTypeLabel: string;
    selectItemType: string;
    itemNameLabel: string;
    chineseNameLabel: string;
    descriptionLabel: string;
    dimensionsSectionTitle: string;
    dimensionsSectionDescription: string;
    lengthLabel: string;
    widthLabel: string;
    heightLabel: string;
    dimensionUnitLabel: string;
    dimensionPlaceholder: string;
    dimensionUnitPlaceholder: string;
    itemImageLabel: string;
    classificationAndUnit: string;
    categoryLabel: string;
    selectCategory: string;
    unitOfMeasureLabel: string;
    selectUom: string;
    pricingInformation: string;
    purchasePriceLabel: string;
    importCostLabel: string;
    importCurrencyLabel: string;
    importCostDescription: string;
    selectImportCurrency: string;
    listPriceLabel: string;
    availableQtyLabel: string;
    reservedQtyLabel: string;
    onHandLabel: string;
    inventoryManagement: string;
    reorderLevelLabel: string;
    reorderLevelDescription: string;
    reorderQtyLabel: string;
    reorderQtyDescription: string;
    maxStockLevelLabel: string;
    customFieldsTitle: string;
    customFieldsDescription: string;
    noCustomFields: string;
    customFieldTrue: string;
    customFieldFalse: string;
    customFieldKeyLabel: string;
    customFieldValueLabel: string;
    customFieldKeyPlaceholder: string;
    customFieldValuePlaceholder: string;
    addCustomField: string;
    deleteCustomField: string;
    moreCustomFieldActions: string;
    moreUnitOptionActions: string;
    addCustomFieldTitle: string;
    editCustomFieldTitle: string;
    customFieldDialogDescription: string;
    saveCustomField: string;
    customFieldKeyRequired: string;
    customFieldDuplicateKey: string;
    customFieldsUpdated: string;
    customFieldsUpdateError: string;
    customFieldDeleted: string;
    customFieldDeleteError: string;
    itemInformationTitle: string;
    itemInformationDescription: string;
    itemInformationCreateDescription: string;
    itemInformationEditDescription: string;
    itemCodeImmutableDescription: string;
    activeStatusLabel: string;
    activeStatusDescription: string;
    editItemAction: string;
    backToItems: string;
    noCategory: string;
    uncategorized: string;
    perUnitPrefix: string;
    marginLabel: string;
    reorderQtyShortLabel: string;
    baseUomLabel: string;
    noImage: string;
    barcodeLabel: string;
    barcodeImageAlt: string;
    primaryBarcodeDescription: string;
    barcodeGeneratedDescription: string;
    noBarcode: string;
    unitOptionsTitle: string;
    unitOptionsDescription: string;
    addUnitOption: string;
    editUnitOption: string;
    unitOptionDialogDescription: string;
    noUnitOptions: string;
    noUnitOptionsDescription: string;
    unitLabel: string;
    qtyPerUnitLabel: string;
    statusLabel: string;
    actionsLabel: string;
    displayLabelLabel: string;
    displayLabelPlaceholder: string;
    defaultLabel: string;
    activeLabel: string;
    inactiveLabel: string;
    baseLabel: string;
    setDefaultAction: string;
    showInInventoryAction: string;
    removeFromInventoryPreviewAction: string;
    inventoryPreviewLabel: string;
    inventoryPreviewEnabled: string;
    inventoryPreviewDisabled: string;
    inventoryPreviewSaveError: string;
    inventoryPreviewInvalidRequestError: string;
    inventoryPreviewForbiddenError: string;
    inventoryPreviewNotFoundError: string;
    inventoryPreviewIneligibleError: string;
    deactivateAction: string;
    activateAction: string;
    deleteAction: string;
    saveUnitOption: string;
    defaultUnitOptionDescription: string;
    activeUnitOptionDescription: string;
    unitOptionValidationError: string;
    unitOptionDuplicateError: string;
    unitOptionAdded: string;
    unitOptionUpdated: string;
    unitOptionDeleted: string;
    unitOptionActivated: string;
    unitOptionDeactivated: string;
    unitOptionDefaultUpdated: string;
    unitOptionSaveError: string;
    unitOptionDeleteError: string;
    qrCodeLabel: string;
    noQrCode: string;
    pricingDetailsTitle: string;
    pricingDetailsDescription: string;
    profitMarginLabel: string;
    reorderSettingsDescription: string;
    inTransitLabel: string;
    itemImageDescription: string;
    qrCodeReadonlyDescription: string;
    noQrCodeAvailable: string;
    workflowInfo: string;
    close: string;
    cancel: string;
    edit: string;
    saving: string;
    updateItem: string;
    saveAndContinue: string;
    itemCodePlaceholder: string;
    supplierCodePlaceholder: string;
    itemNamePlaceholder: string;
    chineseNamePlaceholder: string;
    descriptionPlaceholder: string;
    purchasePricePlaceholder: string;
    importCostPlaceholder: string;
    sopPlaceholder: string;
    sopDescription: string;
    sopReadonlyDescription: string;
    listPricePlaceholder: string;
    reorderLevelPlaceholder: string;
    reorderQtyPlaceholder: string;
    updateSuccess: string;
    missingCompany: string;
    createSuccess: string;
    createSuccessDescription: string;
    updateError: string;
    createError: string;
  };
  itemValidation: {
    codeRequired: string;
    codeMax: string;
    codeFormat: string;
    nameRequired: string;
    nameMax: string;
    chineseNameMax: string;
    supplierCodeMax: string;
    sopMin: string;
    descriptionMax: string;
    uomRequired: string;
    categoryRequired: string;
    purchasePriceMin: string;
    importCostMin: string;
    importCurrencyRequired: string;
    listPriceMin: string;
    dimensionMin: string;
    reorderLevelMin: string;
    reorderQtyMin: string;
  };
  itemLocationsTab: {
    searchLocations: string;
    locationMapOffFloorCount: string;

    title: string;
    description: string;
    moveStock: string;
    locationMap: string;
    locationMapTitle: string;
    locationMapDescription: string;
    locationMapItem: string;
    locationMapWarehouse: string;
    locationMapLoading: string;
    locationMapLoadError: string;
    locationMapLoadErrorDescription: string;
    locationMapRetry: string;
    locationMapNotConfigured: string;
    locationMapNotConfiguredDescription: string;
    locationMapNoMappedLocations: string;
    locationMapItemRack: string;
    locationMapImageError: string;
    loadError: string;
    empty: string;
    warehouse: string;
    onHand: string;
    reserved: string;
    available: string;
    maxStock: string;
    inTransit: string;
    estArrival: string;
    editMaxStock: string;
    printBatchQr: string;
    printingBatchQr: string;
    printBatchQrSuccess: string;
    printBatchQrError: string;
    batchLabelReference: string;
    batchPrintDialogTitle: string;
    batchPrintDialogDescription: string;
    batchLabelCount: string;
    batchLabelCountHelp: string;
    invalidBatchLabelCount: string;
    printBatchLabels: string;
    batchPrintUnit: string;
    selectBatchPrintUnit: string;
    batchPrintUnitHelp: string;
    preferredRackUpdated: string;
    preferredLocationUnavailable: string;
    updatePreferredRackError: string;
    maxStockUpdated: string;
    maxStockError: string;
    selectWarehouseForMaxStock: string;
    enterValidMaxStock: string;
    selectDifferentLocations: string;
    enterValidQuantity: string;
    stockMoved: string;
    moveStockError: string;
    batchCode: string;
    receivedDate: string;
    expirationDate: string;
    editExpiration: string;
    moreBatchActions: string;
    clearExpiration: string;
    expirationBatchDescription: string;
    expirationInvalid: string;
    expirationNotFound: string;
    expirationForbidden: string;
    expirationSaveFailed: string;

    moveDialogTitle: string;
    moveDialogDescription: string;
    sourceWarehouseLabel: string;
    destinationWarehouseLabel: string;
    moveQuantityHelp: string;
    moveUnitLabel: string;
    moveBatchLabel: string;
    moveAllBatchesHelp: string;
    moveSelectedBatchesHelp: string;
    moveBatchSelectAll: string;
    moveBatchSelectionRequired: string;
    moveBatchLimitExceeded: string;
    moveBatchNoneSelected: string;
    moveBatchCountSelected: string;
    moveBatchAllSelected: string;
    moveBatchAllExceptSelected: string;
    moveBatchPageContext: string;
    moveBatchAvailable: string;
    moveSelectedBatchesAvailable: string;
    moveBatchesLoading: string;
    moveBatchesEmpty: string;
    moveBatchesError: string;
    moveBatchesRetry: string;
    moveBatchInsufficientStock: string;
    moveBatchUnavailable: string;
    moveRemoveUnavailableBatches: string;
    moveFullAvailabilityNotMovable: string;
    moveSourceAvailable: string;
    moveAvailabilityUnavailable: string;
    moveAvailabilityLoading: string;
    moveTotalQuantity: string;
    moveQuantityInvalid: string;
    moveStockQuantityInvalid: string;
    moveUnauthorized: string;
    moveForbidden: string;
    moveContextInvalid: string;
    moveDetailsInvalid: string;
    moveWarehouseInvalid: string;
    moveLocationInvalid: string;
    moveItemUnavailable: string;
    moveInsufficientStock: string;
    moveDestinationUnavailable: string;
    moveBatchConflict: string;
    selectWarehouse: string;
    fromLocationLabel: string;
    toLocationLabel: string;
    quantityLabel: string;
    quantityPlaceholder: string;
    maxStockDialogTitle: string;
    maxStockDialogDescription: string;
    maxStockDialogDescriptionFallback: string;
    maxStockPlaceholder: string;
    maxStockHelp: string;
    saveMaxStock: string;
    unnamed: string;
    cancel: string;
    saving: string;
    moving: string;
    preferredBadge: string;
    whereStored: string;
    stockTreeLabel: string;
    onLocationItself: string;
    treeLoadError: string;
    showMoreLocations: string;
    includingSublocations: string;
    storedHere: string;
    setAsPreferred: string;
    moveFromHere: string;
    insideLocation: string;
    moreInTree: string;
    storedDirectlyOn: string;
    batchesIn: string;
    selectLocationHint: string;
    locationsHoldingItem: string;
    preferredLocation: string;
    preferredNotSet: string;
    changePreferredLocation: string;
    preferredDialogTitle: string;
    preferredDialogDescription: string;
    savePreferred: string;
  };
  itemPricesTab: {
    title: string;
    description: string;
    addPrice: string;
    deleteSuccess: string;
    deleteError: string;
    morePriceActions: string;
    empty: string;
    emptyDescription: string;
    priceTier: string;
    tierName: string;
    price: string;
    effectiveFrom: string;
    effectiveTo: string;
    status: string;
    active: string;
    inactive: string;
    actions: string;
    deleteTitle: string;
    deleteDescription: string;
    deleteDescriptionWithName: string;
  };
  priceFormDialog: {
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    priceTierCodeLabel: string;
    priceTierCodeRequired: string;
    priceTierCodePlaceholder: string;
    commonTiers: string;
    priceTierNameLabel: string;
    priceTierNameRequired: string;
    priceTierNamePlaceholder: string;
    priceLabel: string;
    priceRequired: string;
    priceMin: string;
    pricePlaceholder: string;
    currencyCodeLabel: string;
    currencyCodePlaceholder: string;
    currencyCodeDescription: string;
    effectiveFromLabel: string;
    effectiveFromRequired: string;
    effectiveToLabel: string;
    effectiveToDescription: string;
    activeLabel: string;
    cancel: string;
    updateAction: string;
    createAction: string;
    createSuccess: string;
    createError: string;
    updateSuccess: string;
    updateError: string;
    noPriceSelected: string;
  };
  stockTransactionsPage: {
    title: string;
    subtitle: string;
    newTransaction: string;
    searchPlaceholder: string;
    startDate: string;
    endDate: string;
    clearDates: string;
    invalidDateRange: string;
    typePlaceholder: string;
    allTypes: string;
    stockIn: string;
    stockOut: string;
    transfer: string;
    adjustment: string;
    createdAt: string;
    type: string;
    item: string;
    warehouse: string;
    location: string;
    quantity: string;
    reference: string;
    reason: string;
    createdBy: string;
    loadingError: string;
    emptyTitle: string;
    emptyDescription: string;
    badgeIn: string;
    badgeOut: string;
    badgeTransfer: string;
    badgeAdjustment: string;
  };
  stockTransactionDetail: {
    titleDescription: string;
    transactionInformation: string;
    transactionCode: string;
    type: string;
    status: string;
    transactionDate: string;
    reference: string;
    notes: string;
    locationInformation: string;
    sourceLocation: string;
    destinationLocation: string;
    location: string;
    locationUnavailable: string;
    createdBy: string;
    createdAt: string;
    transactionItems: string;
    itemCode: string;
    itemName: string;
    qtyBefore: string;
    quantity: string;
    qtyAfter: string;
    unitCost: string;
    totalCost: string;
    stockValueChanges: string;
    item: string;
    valuationRate: string;
    valueBefore: string;
    valueAfter: string;
    change: string;
    totalCostLabel: string;
    stockIn: string;
    stockOut: string;
    transfer: string;
    adjustment: string;
    statusPosted: string;
    statusDraft: string;
    statusCompleted: string;
    statusCancelled: string;
    loadError: string;
  };
  stockAdjustmentsPage: {
    title: string;
    subtitle: string;
    createAdjustment: string;
    searchPlaceholder: string;
    statusPlaceholder: string;
    typePlaceholder: string;
    allStatus: string;
    allTypes: string;
    draft: string;
    pending: string;
    approved: string;
    posted: string;
    rejected: string;
    physicalCount: string;
    damage: string;
    loss: string;
    found: string;
    qualityIssue: string;
    other: string;
    adjustmentNumber: string;
    type: string;
    date: string;
    warehouse: string;
    location: string;
    reason: string;
    totalValue: string;
    status: string;
    actions: string;
    loadingError: string;
    emptyTitle: string;
    emptyDescription: string;
    itemsCount: string;
    post: string;
    deleteTitle: string;
    deleteDescription: string;
    deleting: string;
    postTitle: string;
    postDescription: string;
    postStepCreateTransaction: string;
    postStepUpdateStock: string;
    postStepUpdateLedger: string;
    summaryLabel: string;
    postActionWarning: string;
    postSuccess: string;
    posting: string;
    postAction: string;
    detailsTitle: string;
    detailsDescription: string;
    detailsLoadError: string;
    retryLoadingDetails: string;
    stockTransaction: string;
    noLocation: string;
    detailsNoLocation: string;
    detailsNoNotes: string;
    stockTransactionPending: string;
    editAdjustment: string;
  };
  stockAdjustmentForm: {
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    generalInformation: string;
    adjustmentTypeLabel: string;
    selectType: string;
    adjustmentDateLabel: string;
    warehouseLabel: string;
    selectWarehouse: string;
    warehouseUnavailable: string;
    locationLabel: string;
    selectLocation: string;
    selectWarehouseFirst: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    notesLabel: string;
    notesPlaceholder: string;
    lineItemsTitle: string;
    addItem: string;
    selectWarehouseBeforeItems: string;
    warehouseUnavailableBeforeItems: string;
    noItems: string;
    noItemsDescription: string;
    item: string;
    batch: string;
    currentQty: string;
    adjustedQty: string;
    difference: string;
    unitCost: string;
    totalValue: string;
    actions: string;
    totalAdjustmentValue: string;
    warehouseLockedHint: string;
    locationHint: string;
    draftLocationRequired: string;
    reselectBatchesForLocation: string;
    batchLocationNeedsReview: string;
    newBatchTag: string;
    removeLine: string;
    linesCount: string;
    increasesCount: string;
    decreasesCount: string;
    cancel: string;
    saving: string;
    updateAction: string;
    createAction: string;
    duplicateBatchLine: string;
    stockAdjustmentLabel: string;
    printBatchMissing: string;
    printBatchSuccess: string;
    printBatchError: string;
    batchPrintDialogTitle: string;
    batchPrintDialogDescription: string;
    batchLabelCount: string;
    batchLabelCountHelp: string;
    invalidBatchLabelCount: string;
    printBatchLabels: string;
    printingBatchLabels: string;
    batchPrintUnit: string;
    selectBatchPrintUnit: string;
    batchPrintUnitHelp: string;
    batchPrintUnitLoadError: string;
    batchPrintUnitUnavailable: string;
  };
  stockAdjustmentValidation: {
    adjustmentDateRequired: string;
    warehouseRequired: string;
    reasonRequired: string;
  };
  stockAdjustmentLineItemDialog: {
    editTitle: string;
    createTitle: string;
    editDescription: string;
    createDescription: string;
    itemLabel: string;
    chooseItem: string;
    searchByCodeOrName: string;
    batchEntryModeLabel: string;
    existingBatchMode: string;
    newBatchMode: string;
    newBatchLocationRequired: string;
    batchLabel: string;
    chooseBatch: string;
    chooseItemBeforeBatch: string;
    searchByBatchOrQr: string;
    noBatches: string;
    loadingBatches: string;
    receivedDateLabel: string;
    expirationDateLabel: string;
    manualBatchCodeLabel: string;
    manualBatchCodePlaceholder: string;
    newBatchIncreaseOnlyHint: string;
    batchOptionMeta: string;
    unassignedLocation: string;
    units: string;
    increaseStock: string;
    decreaseStock: string;
    quantityLabel: string;
    quantityPlaceholder: string;
    unitCostLabel: string;
    newStockLevel: string;
    currentStock: string;
    adjustment: string;
    newStock: string;
    valueImpact: string;
    valueImpactFormula: string;
    receivedOn: string;
    onHandUnit: string;
    increaseStockHint: string;
    decreaseStockHint: string;
    stockPreview: string;
    previewEmpty: string;
    before: string;
    after: string;
    change: string;
    exceedsOnHand: string;
    draftSaveHint: string;
    cancel: string;
    updateAction: string;
    createAction: string;
  };
  stockAdjustmentLineItemValidation: {
    itemRequired: string;
    batchRequired: string;
    uomRequired: string;
    currentQtyMin: string;
    adjustedQtyMin: string;
    unitCostMin: string;
    newBatchIncreaseOnly: string;
    batchLocationIncreaseRequired: string;
    newBatchPositiveQuantity: string;
    batchAlreadyExistsInWarehouse: string;
    saveFailed: string;
    postNoNetChange: string;
    postInsufficientStock: string;
    postForbidden: string;
    postFailed: string;
    receivedDateInvalid: string;
    expirationDateInvalid: string;
    receivedDateConflict: string;
    saveNotFound: string;
    saveNotDraft: string;
    saveBusinessUnitRequired: string;
    saveFieldsRequired: string;
    saveItemsRequired: string;
    saveWarehouseInvalid: string;
    saveItemInvalid: string;
    saveItemMissing: string;
    saveEnteredUnitInvalid: string;
    saveUomInvalid: string;
    saveBatchLocationInvalid: string;
    saveBatchRequired: string;
    saveLocationRequired: string;
    saveLocationInvalid: string;
    saveForbidden: string;
    saveWarehouseImmutable: string;

    batchAvailabilityCheckFailed: string;
  };
  deliveryNotesPage: Record<string, string>;
  deliveryNoteReceivingScan: {
    invalidScan: string;
    scanFullQr: string;
    itemNotFound: string;
    lookupFailed: string;
    ambiguousUnit: string;
    ambiguousItem: string;
    chooseDeliveryNoteLine: string;
    chooseDeliveryNoteLineHint: string;
    selectedDeliveryNoteLineInvalid: string;
    receivingScanForbidden: string;
    startReceivingFirst: string;
    deliveryNoteLineQuantity: string;
    scannedBatch: string;
    sourceBatchAmbiguous: string;
    invalidReceivingReview: string;
    scanQuantityRequired: string;
    receivingScanRecorded: string;
    receivingScanOverage: string;
    receivingScanUnexpected: string;
    confirmReceivingOverage: string;
    confirmReceivingOverageHint: string;
    deliveryNoteNotFound: string;
    unexpectedItemNotFound: string;
    unexpectedItemReviewed: string;
    unexpectedItemReceivingClosed: string;
    unexpectedItemVoidFailed: string;
  };
  deliveryNoteDetailPage: Record<string, string>;
  pickListsPage: Record<string, string>;
  reorderManagementPage: Record<string, string>;
  purchasingOverviewPage: Record<string, string>;
  purchasingOverviewWidgets: Record<string, string>;
  suppliersPage: Record<string, string>;
  supplierForm: Record<string, string>;
  supplierValidation: Record<string, string>;
  stockRequisitionsPage: Record<string, string>;
  purchaseOnOrderPage: Record<string, string>;
  stockRequisitionPage: Record<string, string>;
  documentLines: Record<string, string>;
  stockRequisitionValidation: Record<string, string>;
  purchaseOrdersPage: Record<string, string>;
  purchaseOrderForm: Record<string, string>;
  purchaseOrderLineItemDialog: Record<string, string>;
  purchaseOrderViewDialog: Record<string, string>;
  receiveGoodsDialog: Record<string, string>;
  purchaseOrderValidation: Record<string, string>;
  purchaseReceiptsPage: Record<string, string>;
  purchaseReceiptViewDialog: Record<string, string>;
  purchaseReceiptDetailPage: Record<string, string>;
  reportsPage: Record<string, string>;
  expiredBatchesReport: Record<string, string>;
  inventoryBoxCountReport: Record<string, string>;
  inventoryReportPage: Record<string, string>;
  stockReportsPage: Record<string, string>;
  stockAgingReportPage: Record<string, string>;
  shipmentsReportPage: Record<string, string>;
  deliveryPerformanceReportPage: Record<string, string>;
  productMovementReportsPage: Record<string, string>;
  salesAnalyticsPage: Record<string, string>;
  analyticsFilters: Record<string, string>;
  analyticsDateRangePicker: Record<string, string>;
  analyticsOverviewTab: Record<string, string>;
  analyticsByTimeTab: Record<string, string>;
  analyticsByEmployeeTab: Record<string, string>;
  analyticsByLocationTab: Record<string, string>;
  commissionReportsPage: Record<string, string>;
  customerLedgerReportsPage: Record<string, string>;
  accountsReceivableAgingReportPage: Record<string, string>;
  commissionSummary: Record<string, string>;
  commissionDetails: Record<string, string>;
  commissionByPeriod: Record<string, string>;
  pickingEfficiencyReportPage: Record<string, string>;
  transformationEfficiencyReportPage: Record<string, string>;
  itemLocationBatchReportPage: Record<string, string>;
  loadListsPage: Record<string, string>;
  loadListPage: Record<string, string>;
  linkStockRequisitionsDialog: Record<string, string>;
  loadListValidation: Record<string, string>;
  grnsPage: Record<string, string>;
  grnDetailPage: Record<string, string>;
  tabletPicking: Record<string, string>;
  grnDamagedItemsSection: Record<string, string>;
  stockRequestPage: Record<string, string>;
  stockRequestsPage: {
    title: string;
    subtitle: string;
    deliveryNotes: string;
    createRequest: string;
    searchPlaceholder: string;
    statusPlaceholder: string;
    priorityPlaceholder: string;
    allStatus: string;
    allPriority: string;
    draft: string;
    submitted: string;
    approved: string;
    picking: string;
    picked: string;
    dispatched: string;
    received: string;
    allocating: string;
    partiallyAllocated: string;
    allocated: string;
    partiallyFulfilled: string;
    fulfilled: string;
    completed: string;
    cancelled: string;
    low: string;
    normal: string;
    high: string;
    urgent: string;
    requestNumber: string;
    requestDate: string;
    requiredDate: string;
    requestedByWarehouse: string;
    requestedToWarehouse: string;
    requestedByBusinessUnit: string;
    requestedToBusinessUnit: string;
    priority: string;
    status: string;
    receivedDate: string;
    requestedByUser: string;
    actions: string;
    loadingError: string;
    emptyTitle: string;
    emptyDescription: string;
    edit: string;
    delete: string;
    submit: string;
    approve: string;
    reject: string;
    dispatch: string;
    receive: string;
    cancel: string;
    noActions: string;
    noWarehouse: string;
    noBusinessUnit: string;
    deleteTitle: string;
    deleteDescription: string;
    deleting: string;
    actionRequestLabel: string;
    reasonPlaceholder: string;
    processing: string;
    submitTitle: string;
    submitDescription: string;
    approveTitle: string;
    approveDescription: string;
    rejectTitle: string;
    rejectDescription: string;
    dispatchTitle: string;
    dispatchDescription: string;
    completeTitle: string;
    completeDescription: string;
    cancelTitle: string;
    cancelDescription: string;
    warehousesMustDiffer: string;
    warehouseUnavailable: string;
    warehouseImmutable: string;
  };
  stockRequestValidation: {
    requestDateRequired: string;
    requiredDateRequired: string;
    requestedByRequired: string;
    requestedToRequired: string;
    requestingAndFulfillingMustDiffer: string;
  };
  receiveStockRequestDialog: {
    title: string;
    description: string;
    from: string;
    to: string;
    requiredDate: string;
    status: string;
    receivedDateLabel: string;
    itemsToReceive: string;
    item: string;
    requested: string;
    dispatched: string;
    received: string;
    receiveNow: string;
    location: string;
    selectLocation: string;
    selectWarehouseFirst: string;
    notesLabel: string;
    notesPlaceholder: string;
    cancel: string;
    receiving: string;
    receiveAction: string;
    noWarehouse: string;
    receiveQtyRequired: string;
    receiveSuccess: string;
    receiveError: string;
  };
  receiveStockRequestValidation: {
    receivedDateRequired: string;
    receivedQtyMin: string;
  };
};

export const translations: Record<Locale, TranslationKeys> = {
  en: {
    loginErrors: {
      invalidInput: "Enter your email address and password to sign in.",
      invalidCredentials: "The email or password is incorrect. Check your details and try again.",
      emailNotConfirmed:
        "Confirm your email address before signing in. Check your inbox or contact your administrator for help.",
      accountUnavailable:
        "Your account isn't ready to sign in. Contact your administrator for help.",
      rateLimited: "Too many sign-in attempts. Wait a few minutes, then try again.",
      unavailable:
        "We can't sign you in right now. Please try again in a few minutes. If this keeps happening, contact your administrator.",
      networkError: "We couldn't connect to the sign-in service. Please try again later.",
      timeout: "We couldn't connect to the sign-in service. Please try again later.",
      vanNotAssigned:
        "Your account doesn't have a van warehouse assigned. Contact your supervisor to set one up, then try again.",
    },
    mobileShell: {
      switchBusinessUnit: "Switch business unit. Current: {name}",
    },
    mobilePickDetail: {
      positivePickQuantity: "Enter a quantity greater than zero and no more than {quantity}.",
      wholePackagePickQuantity: "Enter whole {unit} only.",
      partialPickReason: "Choose a reason for the partial pick.",
      pickSaved: "Pick saved.",
      pickSaveFailed: "Unable to save this pick. Retry with the same quantity.",
      pickClaimLost: "Your claim expired. Cancel and scan again to claim this item.",
      pickStockChanged:
        "Stock or reservations changed. Refresh the pick list and choose the source again.",
      chooseLocation: "Where Are You Picking From?",
      chooseLocationHint:
        "This item and batch has stock in multiple locations. Select the actual source.",
      availableToPickQuantity: "Available to pick: {quantity} {unit}",
      suggestedLocation: "Suggested by Pick List",
      loadingLocations: "Loading picking locations...",
      previousLocations: "Previous",
      nextLocations: "Next",
      cancelLocation: "Cancel",
      batchCode: "Batch {batchCode}",
      quantityToPick: "{quantity} {unit} to pick",
      pickedLocationQuantity: "{location} · {quantity} {unit}",
      unknownPickedLocation: "Unknown location",
      pickUnit: "unit",
      availableToPick: "Available to Pick",
      remainingQuantityAvailable: "Remaining Quantity Available",
      otherLocations: "Other Locations",
      shortByQuantity: "Short by {quantity} {unit} · Partial Pick",
      loadMoreLocations: "Load More Locations",
      pickFromLocation: "Pick From {location}",
      itemBatchQrRequired: "Scan the item and batch QR, or paste its full contents.",
      noEligibleSource:
        "No eligible stock for this item and batch. Refresh the pick list or check its assigned batch and location rules.",
      sourceLookupFailed: "Unable to load picking locations. Try again.",
      sourceForbidden: "You no longer have access to this pick list.",
      startBeforeScan: "Start picking before scanning items.",
      qrNotOnList: "This item and batch is not on the remaining pick list.",
      alreadyPicked: "This item is already fully picked. Refresh the list.",
      otherPicker: "{name} is picking this item.",
      differentQr: "This QR is for a different item or batch. Cancel to switch items.",
      confirmAlternative: "Use the button below to confirm the selected location.",
      checkQuantity: "Check the quantity before confirming.",
      qrContents: "Item-batch QR contents",
      pasteQr: "Paste the full QR contents",
      hideQrEntry: "Hide QR entry",
      checkingQr: "Checking item and batch...",
      alternativeLocation: "Alternative picking location",
      qrMatches: "Item and batch match",
      nextPick: "Next Pick",
      linesLeft: "Lines Left: {count}",
      location: "Location",
      map: "Map",
      pickQuantity: "Pick",
      pickHereInstead: "Pick Here Instead",
    },
    mobileDashboard: {
      updatedTime: "Updated {time}",
      goodMorning: "Good morning, {name}",
      goodAfternoon: "Good afternoon, {name}",
      goodEvening: "Good evening, {name}",
      openTasksToday: "Open Tasks Today",
      inProgressCount: "{count} In Progress",
      waitingCount: "{count} Waiting",
      readyCount: "{count} Ready",
      startedCount: "{count} Started",
      pendingCount: "{count} Pending",
      receiving: "Receiving",
      picking: "Picking",
      receivingEmpty: "Nothing to Receive",
      pickingEmpty: "Nothing to Pick",
      allCaughtUp: "All Caught Up",
      noWorkHint: "New work shows up here as soon as it's assigned. Pull down to refresh.",
      queueRowAccessibilityLabel: "{title}: {count}. {detail}",
      quickActions: "Quick Actions",
      quickReceive: "Receive",
      quickPick: "Pick",
      quickScanItem: "Scan Item",
      quickProfile: "Profile",
      continuePicking: "Continue Picking",
      nextUp: "Next Up",
      resume: "Resume",
      start: "Start",
      linesProgress: "{picked} of {total} Lines",
      lineCount: "Lines: {count}",
      resumePicking: "Resume Picking",
      startPicking: "Start Picking",
      pickListActionAccessibilityLabel: "{action}: {code}",
      urgentStockRequests: "Urgent Stock Requests: {count}",
      urgentStockRequestsHint: "Waiting for review in the web app.",
      noUrgentStockRequests: "No Urgent Stock Requests",
      checkAnItem: "Check an Item",
      checkAnItemHint: "Scan a product QR code to see its details.",
      loadError: "Unable to load the warehouse dashboard.",
    },
    common: {
      loading: "Loading...",
      error: "An error occurred",
      success: "Success",
      confirm: "Confirm",
      yes: "Yes",
      no: "No",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      create: "Create",
      new: "New",
      search: "Search",
      filter: "Filter",
      export: "Export",
      import: "Import",
      print: "Print",
      actions: "Actions",
      status: "Status",
      name: "Name",
      code: "Code",
      description: "Description",
      notes: "Notes",
      date: "Date",
      quantity: "Quantity",
      price: "Price",
      total: "Total",
      submit: "Submit",
      close: "Close",
      add: "Add",
      item: "Item",
      items: "Items",
      customer: "Customer",
      warehouse: "Warehouse",
      select: "Select",
      search_: "Search...",
      view: "View",
      allStatuses: "All Statuses",
      draft: "Draft",
      preparing: "Preparing",
      completed: "Completed",
      cancelled: "Cancelled",
      active: "Active",
      inactive: "Inactive",
      activate: "Activate",
      deactivate: "Deactivate",
      usageCount: "Usage Count",
      locked: "(locked)",
      loadMore: "Load more",
      showPassword: "Show password",
      hidePassword: "Hide password",
    },
    transactionEntryErrors: {
      inactive: "Replace or reactivate inactive items, then try again.",
      unavailable: "Replace unavailable items, then try again.",
      unauthorized: "Sign in again, then try again.",
      forbidden: "Ask an administrator for permission to save this transaction.",
      invalid: "Check the transaction details and try again.",
      notFound: "This transaction is no longer available. Refresh the list before trying again.",
      notDraft: "This transaction is no longer a draft. Refresh it to see its current status.",
      insufficientStock: "There is not enough stock. Check item quantities and try again.",
      accountingUnavailable:
        "Ask an administrator to check the accounting settings, then try again.",
    },
    vanSalesItemPicker: {
      loadFailed: "Could not load items for this van.",
      retry: "Retry",
      empty: "No Items Found",
      noMatches: "No available items match your search.",
      noAvailableItems: "This van has no items available for sale.",
      noCountableItems: "This van has no active items to count.",
      search: "Search items…",
      stockQuantity: "Stock: {quantity} {unit}",
      alreadyInCount: "In count",
      countSaveFailed: "Could not save the count. Try again.",
    },
    forms: {
      required: "This field is required",
      invalid: "Invalid value",
      saveSuccess: "Saved successfully",
      saveError: "Failed to save",
      deleteConfirm: "Are you sure you want to delete this?",
      deleteSuccess: "Deleted successfully",
      deleteError: "Failed to delete",
      noResults: "No results found",
      selectItem: "Select an item...",
      noDataFound: "No data found",
    },
    inventoryItemSelect: {
      selectItem: "Select item",
      allItems: "All Items",
      searchItems: "Search by item code or name...",
      noItemsFound: "No items found.",
      loadingItems: "Loading items...",
      loadError: "Could not load items. Try searching again.",
      retryLoadMore: "Retry Loading More",
      outOfStock: "Out of Stock",
      lowStock: "Low Stock",
      stockCount: "Stock: {count}",
    },
    transformation: {
      transformations: "Transformations",
      transformation: "Transformation",
      template: "Template",
      templates: "Templates",
      order: "Order",
      orders: "Orders",
      newTransformation: "New Transformation",
      newTemplate: "New Template",
      transformationOrder: "Transformation Order",
      transformationTemplate: "Transformation Template",
      inputMaterials: "Input Materials",
      inputMaterial: "Input Material",
      outputProducts: "Output Products",
      totalInputCost: "Total Input Cost",
      totalOutputCost: "Total Output Cost",
      costVariance: "Cost Variance",
      orderDate: "Order Date",
      plannedQuantity: "Planned Quantity",
      plannedQuantityRatioHint:
        "Enter a whole-number input or output quantity. The remaining quantities are calculated from the template ratios.",
      selectTemplateForPlannedQuantities:
        "Select a transformation template to view its planned quantities.",
      actualQuantity: "Actual Quantity",
      planned: "Planned",
      consumed: "Consumed",
      produced: "Produced",
      unitCost: "Unit Cost",
      totalCost: "Total Cost",
      scrap: "Scrap",
      prepare: "Prepare",
      complete: "Complete",
      cancelOrder: "Cancel Order",
      prepareOrder: "Prepare Order?",
      completeOrder: "Complete Order?",
      preparing: "Preparing",
      orderPrepared: "Order prepared successfully",
      orderCompleted: "Order completed successfully",
      orderCancelled: "Order cancelled successfully",
      notFound: "not found",
      prepareConfirmation: "This will prepare the order and make it ready for completion.",
      completeConfirmation:
        "This will complete the transformation, consuming input materials and producing output products.",
      cancelConfirmation: "This will cancel the order. This action cannot be undone.",
      manageTemplates: "Manage Templates",
      manageMaterialTransformations: "Manage material and product transformations",
      orderCode: "Order Code",
      searchOrdersPlaceholder: "Search by order code or notes...",
      noOrdersFound: "No transformation orders found",
      createNewOrder: "Create a new transformation order from a template",
      orderDetails: "Order Details",
      selectTemplate: "Select a template",
      selectWarehouse: "Select warehouse",
      warehouseItem: "Warehouse Item",
      selectWarehouseItem: "Select item",
      searchWarehouseItems: "Search by item code or name...",
      noWarehouseItems: "No warehouse items found.",
      loadingWarehouseItems: "Loading warehouse items...",
      plannedExecutionDate: "Planned Execution Date",
      pickDate: "Pick a date",
      createFromTemplate: "Create from Template",
      createFromDescription: "Start blank or copy an active template into this business unit.",
      blankTemplate: "Blank template",
      currentBusinessUnitTemplate: "Existing template in this business unit",
      otherBusinessUnitTemplate: "Template from another business unit",
      selectCopySource: "Select an active template",
      searchCopySources: "Search templates or business units...",
      noActiveCopySources: "No active templates found",
      copySourceListError: "Templates could not be loaded. Please try again.",
      loadingCopySources: "Loading templates...",
      loadingCopySource: "Loading template details...",
      copySourceLoadError: "Failed to load the selected template.",
      copySourceInvalidLayout: "The selected template does not contain a valid sheet layout.",
      copyIndependenceNotice:
        "The copied values are editable. Saving creates an independent active template and does not change the source.",
      copyOfTemplate: "Copy of {name}",
      executeTransformation: "Execute Transformation",
      actualConsumed: "Actual Consumed",
      actualProduced: "Actual Produced",
      enterActualQuantities: "Enter actual quantities for inputs consumed and outputs produced",
      difference: "Difference",
      exceedsPlanned: "Cannot exceed planned quantity",
      wastedQuantity: "Wasted Quantity",
      wasteReason: "Waste Reason",
      enterWasteDetails: "Enter waste details if applicable",
      optional: "Optional",
      tryAdjustingSearchOrStatus: "Try adjusting your search or status filter.",
      notAvailable: "N/A",
      dash: "-",
      templateRequired: "Template is required",
      noTemplatesTitle: "No transformation templates yet",
      noTemplatesDescription:
        "Create a template to define input materials and output products for future transformation orders.",
      warehouseRequired: "Warehouse is required",
      orderDateRequired: "Order date is required",
      plannedQuantityGreaterThanZero: "Planned quantity must be greater than 0",
      plannedQuantityWholeNumbersOnly: "Planned input and output quantities must be whole numbers.",
      plannedQuantityInvalidRatio:
        "This quantity is not valid for the selected template because it would produce a fractional input or output quantity.",
      orderCreatedSuccessfully: "Transformation order created successfully",
      failedCreateTransformationOrder:
        "We couldn't create the transformation order. Please try again. If it continues, contact your administrator.",
      createOrderBusinessUnitUnavailable:
        "Your business unit context changed. Refresh the page and try again.",
      createOrderPermissionLost: "You no longer have permission to create transformation orders.",
      createOrderTemplateUnavailable:
        "The selected template is no longer active or available. Choose another template.",
      createOrderWarehouseUnavailable:
        "The selected warehouse is no longer active or available. Choose another warehouse.",
      createOrderTemplateLinesRequired:
        "The selected template needs at least one input and one primary output. Update the template, then try again.",
      createOrderTemplateItemUnavailable:
        "The selected template references an inactive or deleted item or unit of measure. Reactivate or replace it in the template, then try again.",
      searchTemplatesPlaceholder: "Search templates by code or name...",
      loadingTemplates: "Loading templates...",
      retryLoadingTemplates: "Retry Loading More",
      noActiveTemplates: "No active templates yet. Create one in Manage Templates first.",
      noMatchingTemplates: "No template matches your search.",
      templateListError: "We couldn't load templates. Try again.",
      expectedYieldQuantityWithUom: "{quantity} {uom}",
      expectedYieldAnnouncement: "Expected Yield: {lines}",
      expectedYieldLine: "{quantity} of {item}",
      orderNotesPlaceholder: "Add instructions or context for this order",
      createOrder: "Create Order",
      creatingOrder: "Creating Order...",
      itemColumn: "Item",
      perRunColumn: "Per Run",
      plannedQuantityColumn: "Planned Qty",
      unitColumn: "Unit",
      plannedLineCount: "{count, plural, one {# line} other {# lines}}",
      plannedScale: "Scale",
      plannedScaleValue: "{multiplier}× template",
      createPermissionRequired: "You do not have permission to create stock transformations.",
      createPermissionRequiredDescription:
        "Ask your administrator for the stock transformations create permission, then reload this page.",
      failedExecuteTransformation:
        "We couldn't complete the transformation order. Please try again. If it continues, contact your administrator.",
      completeOrderBusinessUnitUnavailable:
        "Your business unit context changed. Refresh the page and try again.",
      completeOrderPermissionLost:
        "You no longer have permission to complete transformation orders.",
      completeOrderUnavailable: "This transformation order is no longer available.",
      completeOrderStatusChanged:
        "This order is no longer preparing. Refresh the page to see its current status.",
      completeOrderLinesInvalid:
        "The completion lines are invalid. Refresh the order and try again.",
      completeOrderLinesChanged: "The order lines changed. Refresh the order before completing it.",
      completeOrderLinesDuplicate:
        "A completion line was submitted more than once. Refresh the order and try again.",
      completeOrderQuantitiesInvalid:
        "One or more completion quantities are invalid. Review the quantities and try again.",
      completeOrderItemUnavailable:
        "This order references an inactive or deleted input/output item or unit of measure. Reactivate it before completing the order. If it should remain inactive, cancel this order and create a new one from a corrected template.",
      completeOrderInsufficientStock:
        "There is not enough available stock for one or more input materials. Replenish or adjust the stock, then try again.",
      failedOrderAction: "Failed to process order action",
      noReasonProvided: "No reason provided",
      totalExceedsPlanned: "Total exceeds planned",
      totalLessThanPlanned: "Total less than planned",
      wasteReasonRequired: "Waste reason is required",
      totalAccounted: "Total Accounted",
      plannedAdditionalOutputs: "Additional Outputs",
      plannedAdditionalOutputsDescription:
        "Define predetermined inventory items produced by this template but not shown as primary layout cuts.",
      noPlannedAdditionalOutputs: "No additional outputs configured for this template.",
      addAdditionalOutput: "Add Additional Output",
      additionalOutputDialogDescription:
        "Select an inventory item and its quantity per template execution. Its base unit is assigned automatically.",
      selectAdditionalOutputItem: "Select an output item",
      searchAdditionalOutputItems: "Search stock items...",
      noAdditionalOutputItems: "No eligible stock items found.",
      additionalOutputItemsLoadError: "Output items could not be loaded. Please try again.",
      additionalOutputItemRequired: "Output item is required",
      quantityPerTemplate: "Quantity per Template",
      baseUnit: "Base Unit",
      selectItemForBaseUnit: "Select an item",
      baseUnitIsAutomatic: "The item's base unit is used and cannot be changed.",
      additionalOutputNotesPlaceholder: "Optional notes for this template output...",
      additionalOutputImageOptional: "Image (optional)",
      additionalOutputImageChoose: "Choose image",
      additionalOutputImageRequirements: "JPG, PNG, WebP or GIF, up to 4 MB.",
      additionalOutputImageRemove: "Remove image",
      additionalOutputImageTooLarge: "Choose an image that is 4 MB or smaller.",
      additionalOutputImageInvalid: "Choose a valid JPG, PNG, WebP or GIF image.",
      additionalOutputImageUploading: "Uploading image…",
      additionalOutputImageUploadFailed:
        "The image could not be uploaded. Try adding the output again.",
      additionalOutputImageUnavailable:
        "An output image is unavailable. Remove the affected output and add it again with a new image.",
      additionalOutputImagesLoading: "Loading output images…",
      additionalOutputImagesLoadError: "Output images could not be loaded.",
      additionalOutputImagesRetry: "Retry loading images",
      additionalOutputImagePreview: "Output image preview",
      additionalOutputImageView: "Preview image for {item}",
      additionalOutputImageLoadError: "This image could not be displayed.",
      addOutput: "Add Output",
      removeAdditionalOutput: "Remove additional output",
      primaryOutput: "Primary",
      additionalOutput: "Additional",
    },
    transformationTemplateDetail: {
      sheetLayoutKind: "Sheet Layout",
      recipeKind: "Recipe",
      notUsedYet: "Not used in any order yet",
      usedInOrders: "Used in {count, plural, one {# order} other {# orders}}",
      consumes: "Consumes",
      produces: "Produces",
      alsoProduces: "Also Produces",
      notCutFromSheet: "Not Cut From Sheet",
      selectItemHint: "Select an item to find its pieces",
      parentSheetSize: "Parent Sheet {size}",
      cutSizeValue: "{width} × {height} {unit}",
      cutSizes: "Cut {sizes}",
      dimensionValue: "{value} {unit}",
      quantityWithUnit: "{quantity} {unit}",
      pieceRanges: "Pieces {ranges}",
      noMappedPieces: "No pieces mapped on the sheet",
      piecesLabel: "{count, plural, one {Piece} other {Pieces}}",
      sheetUsedLabel: "Sheet Used",
      leftoversLabel: "{count, plural, one {Leftover} other {Leftovers}}",
      leftover: "Leftover",
      leftoverDescription: "Offcut left on the sheet after cutting",
      unmappedPiece: "Not mapped to an output item",
      pieceButtonLabel: "{label}, {size}, {item}",
      unmappedPieceButtonLabel: "{label}, {size}, not mapped",
      leftoverButtonLabel: "{label}, leftover, {size}",
      piecePosition: "Starts {x} × {y} {unit} from top-left",
      pieceInspectorRegion: "Selected piece",
      pieceInspectorHint: "Select a piece on the sheet to see its item and position.",
      sheetLayoutRegion: "Sheet layout",
      templateImageRegion: "Template image",
      viewTemplateImage: "View full-size template image",
      templateImageAlt: "{name} template image",
      noLayoutPreview: "No layout preview available",
      noInputs: "No inputs configured.",
      noOutputs: "No outputs configured.",
      description: "Description",
      locked: "Locked",
    },
    framingDialog: {
      stockHint: "stock +10%",
      noRateForMode: "No price",
      configureSection: "Configure {section}",
      singleMat: "Single mat",
      doubleMat: "Double mat",
      tripleMat: "Triple mat",
      noMatting: "No matting",
      noBoardChosen: "No board chosen",
      noneChosen: "None chosen",
      noGlazing: "No glazing",
      border: "border",
      sheetsLabel: "sheet",
      addTitle: "Configure frame",
      editTitle: "Edit frame",
      chopJoinLede:
        "The customer is billed per part — every material becomes its own invoice line.",
      framingLede: "The customer is billed one price for the finished frame. Parts stay internal.",
      chopJoinMode: "Chop & join",
      framingMode: "Framing",
      frameSection: "Frame & artwork",
      moulding: "Moulding",
      selectMoulding: "Select a moulding",
      chooseMouldingFirst:
        "Choose a moulding first — dimensions and components unlock once it is selected.",
      mouldingRateMissing:
        "This moulding has no {mode} price. Set one on the item before quoting it this way.",
      fittingItemsMissing:
        "Selected fitting items are unavailable. Wait for the catalogue to load; if this persists, check the fitting items in Item Master or deselect them.",
      length: "Length",
      width: "Width",
      frameWidth: "Frame width",
      frameRate: "Frame rate",
      quantity: "Qty",
      sizeModeArtwork: "Artwork size",
      sizeModeOutside: "Outside size",
      sizeModeArtworkHint: "Frame outside = mat outer + 2 × frame width.",
      sizeModeOutsideHint: "Artwork = outside size − 2 × frame width, less the mat border.",
      mattingSection: "Matting",
      boardSource: "Who supplies the board",
      storeBoard: "Store",
      customerBoard: "Customer",
      addMatLayer: "Add mat layer",
      topMat: "Top mat",
      secondMat: "2nd mat",
      thirdMat: "3rd mat",
      removeLayer: "Remove mat layer {position}",
      selectMatBoard: "Select a mat board",
      borderL: "Border L",
      borderW: "Border W",
      revealL: "Reveal L",
      revealW: "Reveal W",
      ratePerSqIn: "Rate / sq in",
      ratePerInch: "Rate / inch (L + W)",
      discountRate: "Disc %",
      topMatHint: "Border runs from the mat edge to the opening.",
      additionalInstructions: "Additional instructions",
      lowerMatHint: "Reveal is the band visible beneath the mat above.",
      linkAxes: "Link L and W so they stay equal",
      unlinkAxes: "Unlink to enter L and W separately",
      linkedHint: "L and W are linked. Unlink to set an uneven border.",
      unlinkedHint: "L and W are set separately.",
      matBorder: "Mat border",
      zoomPreview: "Enlarge preview",
      zoomPreviewHint: "Drawn to scale — a quarter-inch reveal is a quarter inch here.",
      borderSingleHint: "Measured from the mat edge to the opening.",
      borderSharedHint:
        "{count} mat(s) below the top each reveal {reveal}″ from within this border, leaving {topFace}″ of top mat showing. The frame size does not change.",
      revealsFixed: "reveals {reveal}″",
      borderTooNarrow: "Widen the border to add another mat — each one takes a quarter inch of it.",
      glazingSection: "Glazing",
      selectGlazing: "Select glazing",
      sheets: "Sheets",
      cutToMatOuter: "Cut to mat outer",
      backingSection: "Backing & fitting",
      selectBacking: "Select a backing board",
      flexipoints: "Flexipoints",
      multipoints: "Multipoints",
      lSupport: "L-support",
      small: "Small",
      big: "Big",
      fractionFor: "Fraction for {item}",
      matOuter: "Mat cut",
      frameOutside: "Frame outside",
      footage: "Footage",
      lineTotal: "Line total",
      billedLinesCount: "Customer sees {count} billed lines",
      billedAsOneLine: "Customer sees one billed line",
      finishedFrameLine: "Finished frame — {count} parts rolled up",
      cancel: "Cancel",
      saveChanges: "Save changes",
      addToQuotation: "Add to quotation",
      saveToQuotation: "Save to quotation",
    },
    putawayStationPage: {
      title: "Putaway Station",
      description: "Post pending stock into final warehouse locations.",
      openTasks: "{count} open tasks",
      taskCount: "{count} tasks",
      searchPlaceholder: "Search source, reference, or batch...",
      statusFilter: "Task status",
      openTasksFilter: "Open",
      completedTasksFilter: "Completed",
      allTasksFilter: "All",
      apply: "Apply",
      source: "Source",
      item: "Item",
      warehouse: "Warehouse",
      assignAtPutaway: "Choose during putaway",
      unit: "Unit",
      qtyPerUnit: "Qty/Unit",
      totalQty: "Total Qty",
      status: "Status",
      statusPending: "Pending",
      statusPartial: "Partial",
      statusCompleted: "Completed",
      statusCancelled: "Cancelled",
      action: "Action",
      loading: "Loading putaway tasks...",
      empty: "No pending putaway tasks",
      refreshing: "Refreshing...",
      select: "Select",
      postTitle: "Post Putaway",
      reprintTitle: "Print Putaway Labels",
      location: "Location",
      loadingLocations: "Loading locations...",
      selectLocation: "Select location",
      batchCode: "Batch Code",
      quantity: "Quantity",
      printBoxLabels: "Print box labels",
      printBoxLabelsDescription:
        "Print labels after posting this stock into the selected final location.",
      labelCount: "Number of Labels",
      qtyPerLabel: "Qty per label: {count}",
      post: "Post Putaway",
      postAndPrint: "Post & Print Labels",
      postPutawaySuccess: "Putaway posted successfully",
      postPutawayError: "Failed to post putaway",
      postExpirationInvalid:
        "The expiration date would fall after year 9999. Shorten the duration in Item Categories, then try again.",
      postReceiptUnavailable:
        "The goods receipt for this task is unavailable. Refresh the task list and contact your inventory administrator if the task is still listed.",
      postTimezoneInvalid:
        "The receiving warehouse’s business unit has an invalid timezone. Ask an administrator to correct it in Business Unit Settings, then try again.",
      putawayLabelReference: "PUTAWAY",
      printLabelsSuccess: "Box labels sent to printer",
      printLabelsError: "Putaway was posted, but labels failed to print",
      reprintLabels: "Print Labels",
      noLabelsToPrint: "No posted labels found for this putaway",
      reprintLabelsSuccess: "Box labels sent to printer",
      reprintLabelsError: "Failed to print putaway labels",
      selectTask: "Select a putaway task to post it into a final location.",
      pagination: "Page {page} of {totalPages} - {total} tasks",
      previous: "Previous",
      next: "Next",
    },
    pagination: {
      rowsPerPage: "Rows per page",
      pageOf: "Page {currentPage} of {totalPages}",
      showing: "Showing {startItem} to {endItem} of {totalItems} items",
      goToFirstPage: "Go to first page",
      goToPreviousPage: "Go to previous page",
      goToNextPage: "Go to next page",
      goToLastPage: "Go to last page",
      previous: "Previous",
      next: "Next",
    },
    navigation: {
      loadingDestination: "Loading {destination}…",
      Home: "Home",
      Dashboard: "Dashboard",
      Inventory: "Inventory",
      "Item Master": "Item Master",
      "Item Categories": "Item Categories",
      "Stock In Transit": "Stock In Transit",
      "Create Item": "Create Item",
      "Edit Item": "Edit Item",
      Warehouse: "Warehouse",
      Location: "Location",
      Warehouses: "Warehouses",
      "Stock Transactions": "Stock Transactions",
      Reservations: "Reservations",
      "Stock Adjustments": "Stock Adjustments",
      "Stock Transfers": "Stock Transfers",
      "Delivery Notes": "Delivery Notes",
      "Pick Lists": "Pick Lists",
      "Stock Transformations": "Stock Transformations",
      "Transformation Order Details": "Transformation Order Details",
      "Putaway Station": "Putaway Station",
      Manufacturing: "Manufacturing",
      Orders: "Orders",
      Production: "Production",
      "Reorder Management": "Reorder Management",
      Sales: "Sales",
      "Point of Sale": "Point of Sale",
      "POS Transactions": "POS Transactions",
      Customers: "Customers",
      Quotation: "Quotation",
      Quotations: "Quotations",
      "Job Orders": "Job Orders",
      "Sales Orders": "Sales Orders",
      Invoices: "Invoices",
      Purchasing: "Purchasing",
      Overview: "Overview",
      Suppliers: "Suppliers",
      "Stock Requisitions": "Stock Requisitions",
      "On Order": "On Order",
      "Load Lists": "Load Lists",
      "Goods Receipt Notes": "Goods Receipt Notes",
      Reports: "Reports",
      "Reports Directory": "Reports Directory",
      "Stock Reports": "Stock Reports",
      Admin: "Admin",
      Users: "Users",
      Roles: "Roles",
      "Activity Logs": "Activity Logs",
      "activity-logs": "Activity Logs",
      Settings: "Settings",
      "Company Settings": "Company Settings",
      "Business Units": "Business Units",
      dashboard: "Dashboard",
      inventory: "Inventory",
      items: "Item Master",
      "item-categories": "Item Categories",
      "stock-in-transit": "Stock In Transit",
      warehouses: "Warehouses",
      stock: "Stock Transactions",
      reservations: "Reservations",
      adjustments: "Stock Adjustments",
      "stock-requests": "Stock Transfers",
      "delivery-notes": "Delivery Notes",
      "pick-lists": "Pick Lists",
      transformations: "Stock Transformations",
      putaway: "Putaway Station",
      templates: "Templates",
      reorder: "Reorder Management",
      purchasing: "Purchasing",
      overview: "Overview",
      suppliers: "Suppliers",
      "stock-requisitions": "Stock Requisitions",
      "on-order": "On Order",
      "load-lists": "Load Lists",
      grns: "Goods Receipt Notes",
      reports: "Reports",
      profile: "My Profile",
      "change-password": "Change Password",
      preferences: "My Preferences",
      admin: "Admin",
      users: "Users",
      roles: "Roles",
      settings: "Settings",
      "business-units": "Business Units",
      "Delivery Note": "Delivery Note",
      "Delivery Note Details": "Delivery Note Details",
      "Stock Requisition Details": "Stock Requisition Details",
      "Load List Details": "Load List Details",
      "Stock Transfer Details": "Stock Transfer Details",
      "GRN Details": "GRN Details",
    },
    quickActions: {
      label: "Quick actions",
      utilitiesLabel: "Utilities",
      addItem: "Add new item",
      newStockRequisition: "New stock requisition",
      newStockRequest: "New stock request",
      newQuotation: "New quotation",
      newSalesOrder: "New sales order",
      unitConverter: "Unit converter",
    },
    itemCategorySelect: {
      allCategories: "All Categories",
      selectCategory: "Select category",
      searchPlaceholder: "Search categories...",
      empty: "No categories found",
      loading: "Loading categories...",
      loadError: "Unable to load categories. Try searching again.",
      retryLoadMore: "Retry Loading More",
    },
    itemCategoriesPage: {
      title: "Item Categories",
      description: "Set expiration durations for newly received batches by category.",
      searchCategories: "Search categories",
      category: "Category",
      shelfLife: "Shelf Life",
      lastUpdated: "Last Updated",
      notSet: "Not Set",
      filterByExpiration: "Filter by Expiration",
      filterAll: "All",
      filterSet: "Set",
      filterNotSet: "Not Set",
      filterWithCount: "{label} ({count, number})",
      durationDays: "{count, plural, one {# day} other {# days}}",
      durationMonths: "{count, plural, one {# month} other {# months}}",
      durationYears: "{count, plural, one {# year} other {# years}}",
      durationYearsAndMonths:
        "{years, plural, one {# year} other {# years}} and {months, plural, one {# month} other {# months}}",
      empty: "No matching item categories.",
      loadError: "Could not load item categories.",
      retry: "Try Again",
      viewForbidden: "You do not have permission to view item categories.",
      editExpirationFor: "Edit Expiration for {name}",
      moreActionsFor: "More Actions for {name}",
      expirationRule: "Expiration Rule",
      noAutomaticExpiration: "No Automatic Expiration",
      noAutomaticExpirationDescription:
        "Batches get an expiration date only if one is entered manually.",
      yearsAndMonths: "Years and Months",
      yearsAndMonthsDescription: "A calendar shelf life, such as 1 year and 6 months.",
      days: "Days",
      daysDescription: "An exact count from 1 to {max, number} days.",
      months: "Months",
      years: "Years",
      durationRangeHint: "{min, number} to {max, number}",
      yearsInvalid: "Enter whole years from 0 to {max, number}.",
      monthsInvalid:
        "Enter whole months from 0 to {max, number}. Add a year for 12 months or more.",
      calendarTotalInvalid: "Choose a total between 1 month and {maxYears, number} years.",
      invalidDaysDuration: "Enter a whole number from 1 to {max, number} days.",
      previewExpiresOn: "A batch received today expires on <strong>{date}</strong>.",
      previewNoExpiration: "New batches in this category get no expiration date.",
      previewUnavailable: "The expiration preview appears once the duration is valid.",
      howRuleApplies: "How This Rule Applies",
      ruleNewBatchesOnly:
        "Only new batches use it. Existing batches and manually entered dates keep their dates.",
      ruleSupplierReceivingDate: "Supplier batches count from the GRN receiving date.",
      ruleMovesKeepSourceDate:
        "Warehouse moves and delivery-note receipts keep the source batch’s expiration.",
      invalidSettings: "Check the expiration duration, then try again.",
      categoryUnavailable:
        "This category is no longer available. Close this panel and refresh the list.",
      editForbidden: "You do not have permission to edit this category’s expiration duration.",
      signInRequired: "Sign in again to save this expiration duration.",
      saveError: "Could not save the expiration duration. Try again.",
      saveSuccess: "Expiration duration saved.",
      saving: "Saving…",
    },
    warehouseSelect: {
      allWarehouses: "All warehouses",
      selectWarehouse: "Select warehouse",
      searchPlaceholder: "Search warehouses...",
      empty: "No warehouses found.",
      loading: "Loading warehouses...",
    },
    warehouseLocationSelect: {
      noLocation: "No location",
      selectLocation: "Select location",
      selectWarehouseFirst: "Select a warehouse first",
      searchPlaceholder: "Search locations...",
      empty: "No locations found.",
      loading: "Loading locations...",
    },
    businessUnitSwitcher: {
      company: "Company",
      businessUnit: "Business unit",
      noBusinessUnit: "No business unit",
      default: "Default",
      loading: "Loading business units...",
      retry: "Retry",
      noMatches: "No matching companies or business units",
      noCompanyUnits: "No business units available for this company",
      noUnits: "No business units available",
      searchPlaceholder: "Search business unit...",
      selectBusinessUnit: "Select business unit",
      loadError: "Failed to load business units",
    },
    businessUnitSelect: {
      selectBusinessUnit: "Select business unit",
      searchPlaceholder: "Search business units...",
      empty: "No business units found.",
      loading: "Loading business units...",
      selectWarehouse: "Select warehouse",
      searchWarehousePlaceholder: "Search warehouses...",
      emptyWarehouses: "No warehouses found.",
      loadingWarehouses: "Loading warehouses...",
    },
    unitConverter: {
      title: "Unit converter",
      description:
        "Convert within or between US customary and metric systems without leaving your task.",
      close: "Close unit converter",
      conversionMode: "Conversion mode",
      imperialSystem: "Imperial only (US customary)",
      metricSystem: "Metric only",
      imperialToMetric: "Imperial → Metric",
      metricToImperial: "Metric → Imperial",
      measurementType: "Measurement type",
      value: "Value",
      valuePlaceholder: "Enter a value",
      from: "From",
      to: "To",
      swapUnits: "Swap units",
      result: "Result",
      invalidValue: "Enter a valid number to convert.",
      length: "Length",
      mass: "Mass",
      volume: "Volume",
      temperature: "Temperature",
      inch: "Inch",
      foot: "Foot",
      yard: "Yard",
      mile: "Mile",
      millimeter: "Millimeter",
      centimeter: "Centimeter",
      meter: "Meter",
      kilometer: "Kilometer",
      ounce: "Ounce",
      pound: "Pound",
      gram: "Gram",
      kilogram: "Kilogram",
      teaspoon: "Teaspoon",
      tablespoon: "Tablespoon",
      fluidOunce: "Fluid ounce",
      cup: "Cup",
      pint: "Pint",
      quart: "Quart",
      gallon: "Gallon",
      milliliter: "Milliliter",
      liter: "Liter",
      fahrenheit: "Fahrenheit",
      celsius: "Celsius",
    },
    manufacturingFloorPage: {
      title: "Production",
      subtitle: "Manage production job orders",
      materialShortageBlocksStart: "Material shortage · cannot start",
      materialShortage: "Material shortage detected",
      residualMaterialsNotice:
        "Warehouse materials are incomplete. This job may proceed using residual materials.",
      updateSuccess: "Order updated",
      updateFailed: "Failed to update production order",
      viewJobOrder: "View JO",
      jobOrder: "Job Order",
      jobOrderPreviewDescription: "Job requisition details for production reference.",
      jobOrderLoadError: "Unable to load the job order details.",
      retryJobOrder: "Retry",
    },
    warehousesPage: {
      title: "Warehouse Management",
      subtitle: "Manage warehouse locations and storage facilities",
      createWarehouse: "Create Warehouse",
      searchPlaceholder: "Search warehouses...",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      loadingError: "Error loading warehouses. Please try again.",
      empty: "No warehouses found",
      location: "Location",
      manager: "Manager",
      contact: "Contact",
      locations: "Locations",
      floorMap: "Floor Map",
      moreActionsFor: "More actions for {name}",
      deleteTitle: "Delete Warehouse",
      deleteDescription: "Are you sure you want to delete this warehouse?",
      deleteDescriptionWithName:
        'Are you sure you want to delete "{name}"? This action cannot be undone.',
      deleteSuccess: "Warehouse deleted successfully",
      deleteError: "Failed to delete warehouse",
      notFoundError: "This warehouse is not available in the active business unit.",
      contextRequiredError: "Select a business unit before managing warehouses.",
    },
    pickAllocationScope: {
      scopeInvalid: "Choose an active location in its source warehouse.",
      insufficient:
        "There is not enough eligible stock in this scope. Choose a wider scope or reduce the requested quantity.",
      sourceUnavailable: "A stock source changed. Refresh availability and retry.",
      alreadyActive:
        "This delivery note already has an active pick list. Open that pick list to continue.",
      forbidden: "You do not have permission to allocate this stock.",
      failed: "The pick list could not be created. Refresh and try again.",
      created: "Pick list created",

      title: "Allocation location (optional)",
      description:
        "Leave a warehouse location empty to use that whole warehouse. Selecting a location includes its eligible descendants. FIFO applies within each warehouse's selected scope.",
    },
    warehouseLocationsPage: {
      deleteLocation: "Delete location",
      deleteLocationTitle: "Delete {location}?",
      deleteLocationDescription:
        "Only empty locations can be deleted. Remove all child locations, move any stock, and finish or cancel reservations and pending putaway first. Historical records will be preserved.",
      locationDeleted: "Location deleted",
      deleteLocationError: "Could not delete this location. Refresh and try again.",
      deleteLocationInUse:
        "Cannot delete: move remaining stock, release reservations, and complete or cancel putaway tasks first.",
      deletingLocation: "Deleting…",
      deleteLocationForbidden:
        "You do not have permission to delete locations. Contact your administrator.",

      editConflict: "The location changed during this operation. Refresh and retry.",
      parentLocation: "Parent location",
      parentHelp:
        "Optional. Leave empty for a warehouse-level location. Any location type can contain other types.",
      locationPath: "Location address",
      warehouseRoot: "Warehouse locations",
      searchLocations: "Search location addresses",
      hierarchyHelp:
        "Open a location to manage its children. Capacity measures direct stock; subtree quantity includes all descendants and is not additional stock.",
      subtreeQuantity: "Stocks",
      openLocation: "Open {location}",
      parentInvalid: "Choose an active parent in the same warehouse.",
      hierarchyCycle:
        "A location cannot be inside itself or its descendants. Choose another parent.",
      hasChildren: "Manage child locations before disabling or deleting this location.",
      locationIsPreferred:
        "This location is still preferred by an item. Reassign or clear its preferred location before deleting.",
      locationInUse: "Move stock and finish or cancel open work before changing this location.",
      ownershipImmutable: "Use Move Stock to transfer inventory to another warehouse.",
      typeZone: "Zone",
      typeAisle: "Aisle",
      typeRack: "Rack",
      typeShelf: "Shelf",
      typeBin: "Bin",
      typeCrate: "Crate",

      title: "Warehouse Locations",
      subtitle: "Manage storage locations and their quantity capacity for this warehouse.",
      addLocation: "Add Location",
      loadErrorTitle: "Failed to load warehouse locations",
      loadErrorDescription: "Please refresh the page and try again.",
      emptyTitle: "No locations yet",
      emptyDescription:
        "Create the first warehouse location to start organizing stock movement and storage.",
      code: "Code",
      name: "Name",
      type: "Type",
      capacity: "Used / Max",
      occupancy: "Occupancy",
      status: "Status",
      actions: "Actions",
      active: "Active",
      inactive: "Inactive",
      edit: "Edit",
      disable: "Disable",
      enable: "Enable",
      editTitle: "Edit Location",
      addTitle: "Add Location",
      editDescription: "Update location details for this warehouse.",
      addDescription: "Define a storage location within this warehouse.",
      codeGenerated: "Auto Generated",
      codeTooLong:
        "This parent would produce a code over 100 characters. Choose a shallower parent.",
      codeReadOnly: "Codes are generated automatically. Refresh this form and try again.",
      namePlaceholder: "Rack A",
      locationType: "Location Type",
      selectType: "Select type",
      maxCapacity: "Maximum Capacity",
      maxCapacityPlaceholder: "Enter maximum quantity",
      maxCapacityHelp:
        "Maximum total on-hand quantity this location can hold. Leave blank when not configured.",
      activeHelp: "Inactive locations are hidden from selection.",
      cancel: "Cancel",
      saving: "Saving...",
      updateLocation: "Update Location",
      createLocation: "Create Location",
      createdSuccess: "Location created successfully",
      updatedSuccess: "Location updated",
      createError: "Failed to create location",
      updateError: "Failed to update location",
      capacityPositive: "Maximum capacity must be greater than zero.",
      invalidLocation: "Check the location details and enter a positive maximum capacity.",
      codeExists: "The generated code conflicts with another location. Refresh and try again.",
      capacityRequiresStorable: "Enable storage before configuring a maximum capacity.",
      locationNotFound: "This location is no longer available. Refresh the page and try again.",
      capacityEmpty: "Empty",
      capacityPartial: "Partially occupied",
      capacityFull: "Full",
      capacityOver: "Over capacity",
      capacityNotConfigured: "—",
      capacityNotStorable: "Not storable",
      addSublocation: "Add Sublocation",
      addInside: "Add Inside",
      addSublocationTitle: "Add Sublocation",
      addSublocationDescription: "Create a location inside the selected parent.",
      insideLabel: "Inside",
      warehouseLevel: "Warehouse Level",
      changeParent: "Change",
      typeSuggested: "Suggested from other locations at this level.",
      typeHelp: "Type is a label only. Any type can contain any other type.",
      use: "Use",
      useStoreAndPick: "Store & Pick",
      useStoreAndPickHelp: "Stock can be put away here and picked for orders.",
      useStoreOnly: "Store Only",
      useStoreOnlyHelp: "Keeps stock, such as reserve or overflow, but is never used for picking.",
      useOrganizeOnly: "Organize Only",
      useOrganizeOnlyHelp: "Groups other locations and holds no stock itself.",
      addressPreview: "Full Address",
      addressPreviewHelp: "Shown on pick lists, labels, and reports.",
      addressPreviewEmpty: "Enter a code to preview the address.",
      addressPreviewLoading: "Loading the parent address...",
      saveAndAddAnother: "Save & Add Another",
      createSublocation: "Create Sublocation",
      emptyChildrenTitle: "No Sublocations in {location}",
      emptyChildrenDescription:
        "Add a sublocation here. Existing stock stays on {location}; use Move Stock to place it in a new sublocation.",
      structure: "Structure",
      structureLabel: "Location structure",
      structureDescription: "Choose a location to open it.",
      treeLoadingProgress: "Loading locations: {loaded} of {total}",
      treeRetry: "Retry",
      expandAll: "Expand All",
      collapseAll: "Collapse All",
      viewAllInTable: "View all {count} in table",
      treeLoadError: "Could not load these locations.",
      searchScope: "Search scope",
      searchThisBranch: "This Branch",
      searchWholeWarehouse: "Whole Warehouse",
      searchInBranch: "Search addresses in {location}",
      showInHierarchy: "Show in Hierarchy",
      move: "Move",
      moreActionsFor: "More actions for {code}",
      stockHere: "Stock Here",
      includingSublocations: "Including Sublocations",
      sublocationCount: "Sublocations",
      moveUnavailable: "Move is unavailable: {reason}",
      reasonBranchInUse: "This branch holds stock or has open work.",
      reasonActiveChildren:
        "Disable its {count, plural, one {# active sublocation} other {# active sublocations}} first.",
      reasonParentInactive: "Enable {code} first.",
      reasonUsedHere: "Stock or pending putaway is at this location.",
      reasonReservedHere: "Stock here is reserved for open pick lists.",
      moveTitle: "Move {location}",
      moveDescription:
        "Moving regenerates this location’s code and all descendant codes. Replace printed labels after the move.",
      moveInto: "Move Into",
      moveExcludedHelp: "This location and its sublocations are hidden from the list.",
      moveBlockedTitle: "This branch can't be moved yet",
      moveBlockedDescription:
        "A location can only change parent when nothing inside it holds stock or has open work.",
      blockedOnHand: "{quantity} on hand in {count, plural, one {# location} other {# locations}}",
      blockedReserved: "{quantity} reserved for open pick lists",
      blockedPutaway:
        "{count, plural, one {# pending putaway task} other {# pending putaway tasks}}",
      blockedAlternative:
        "Create the new structure, then use Move Stock to relocate inventory. Existing stock is never redistributed automatically.",
      moveSublocationsImpact:
        "{count, plural, =0 {No sublocations move with it.} one {# sublocation moves with it and gets a new address.} other {# sublocations move with it and get new addresses.}}",
      moveStockUnchanged:
        "Stock stays on the same locations; pick lists and labels show the new address.",
      moveSubmit: "Move Location",
      moveSuccess: "Location moved",
      moveError: "Failed to move location",
      close: "Close",
      useMoveToChangeParent: "Use Move to change where this location belongs.",
      renameImpact:
        "This also updates the address of {count, plural, one {# sublocation} other {# sublocations}}.",
      locationMissingTitle: "Location Not Found",
      locationMissingDescription:
        "It may have been removed, or it belongs to another business unit.",
      backToWarehouseLevel: "Back to Warehouse Level",
      emptySearchTitle: "No Matching Locations",
      emptySearchDescription: "Try another code, name, or address, or search the whole warehouse.",
      addMultiple: "Add Multiple",
      addMultipleTitle: "Add Multiple Locations",
      addMultipleSublocationsTitle: "Add Multiple Sublocations",
      addMultipleDescription:
        "Create up to {max} numbered locations at once, such as Bin 1 to Bin 20.",
      batchNumbering: "Name numbering",
      batchFrom: "From",
      batchTo: "To",
      batchNamePrefix: "Name Prefix",
      batchCapacityEach: "Maximum Capacity Each",
      batchCreateActive: "Create as active",
      batchPreview: "Preview",
      batchPreviewSummary: "{newCount} new locations",
      batchPreviewError: "Could not preview these locations. Try again.",
      batchAllOrNothing: "All or nothing: if any location fails, none are created.",
      batchCreateButton:
        "{count, plural, =0 {Create Locations} one {Create # Location} other {Create # Locations}}",
      batchCreateError: "Failed to create locations",
      batchRangeWholeNumbers: "Enter whole numbers from 0 to 999999.",
      batchRangeLimit: "Enter a range of up to {max} numbers, with To not smaller than From.",
      batchInvalid:
        "Check the range: up to 100 numbers, codes up to 100 characters, and names up to 200 characters.",
      batchCreated: "{count, plural, one {Created # location} other {Created # locations}}",
      copyStructure: "Copy Structure",
      copyTitle: "Copy {location}",
      copyDescription:
        "Copy this location and all its sublocations with new codes. Use this to repeat a rack, shelf, or zone layout.",
      copyInto: "Copy Into",
      copyDestinationHelp:
        "The copy keeps the same layout below the location you choose. This location's own branch is not available.",
      copyRename: "Names",
      copyNameFind: "Replace in Names (Optional)",
      copyNameReplace: "With",
      copyRenameHelp:
        "Codes are assigned automatically on save. Leave the name replacement empty to keep names.",
      copyPreviewSummary: "{count, plural, one {# location} other {# locations}}",
      copyPreviewError: "Could not preview this copy. Try again.",
      copyNotCopied:
        "Type, use, capacity, and active settings are copied. Stock, reservations, and floor-map positions are not.",
      copyButton:
        "{count, plural, =0 {Copy Locations} one {Copy # Location} other {Copy # Locations}}",
      copyError: "Failed to copy locations",
      copyCreated: "{count, plural, one {Copied # location} other {Copied # locations}}",
      copyInvalid:
        "Check the copied names and destination. Codes must fit within 100 characters and names within 200.",
      copyTooLarge: "Copy at most 200 locations at a time. Copy a smaller branch instead.",
      browse: "Browse",
      browseTitle: "Choose a Location",
      browseDescription: "Expand levels and choose where this belongs.",
      showMoreLocations: "Show {count} more",
    },
    warehouseFloorMap: {
      floor: "Floor",
      floorLabel: "Floor {number}",
      floorNumber: "Floor number",
      selectFloor: "Select a floor",
      searchFloors: "Search by floor number or name...",
      loadingFloors: "Loading floors...",
      noFloors: "No configured floors found.",
      addFloor: "Add floor",
      openFloor: "Open floor",
      invalidFloorNumber: "Enter a positive whole floor number.",
      discardTitle: "Discard unsaved changes?",
      discardDescription: "Switching floors will discard the changes to this map.",
      keepEditing: "Keep editing",
      discardChanges: "Discard changes",
      versionConflict:
        "This floor was changed by another editor. Reload the map and apply your changes again.",
      rackFloorConflict:
        "A rack is already mapped on another floor. Remove and save its mapping on that floor before mapping it here.",
      invalidMap:
        "Check the map details. Racks must be active, belong to this warehouse, and be mapped only once.",
      reloadError:
        "The map was saved, but could not be reloaded. Reload it before making more changes.",
      reloadMap: "Reload map",
      warehouseUnavailable:
        "This warehouse is unavailable. Return to the warehouse list and choose an active warehouse.",
      signInAgain: "Your session has expired. Sign in again before saving.",
      title: "Warehouse Floor Map",
      subtitle:
        "Select or add a floor, upload its plan, and mark the racks used during mobile picking.",
      mapName: "Map name",
      image: "Floor-plan image",
      uploadImage: "Upload image",
      replaceImage: "Replace image",
      imageHelp: "Use a PNG, JPEG, or WebP image up to 10 MB.",
      rack: "Rack to map",
      selectRack: "Select a rack",
      searchRack: "Search racks...",
      noRack: "No active racks found.",
      loadingRacks: "Loading racks...",
      drawHelp: "Select a rack, then drag across its complete footprint on the map.",
      mappedRacks: "Mapped racks",
      noMappedRacks: "No racks have been marked yet.",
      removeMapping: "Remove",
      save: "Save floor map",
      saving: "Saving...",
      loadError: "Failed to load the warehouse floor map.",
      saveSuccess: "Warehouse floor map saved.",
      saveError: "Failed to save the warehouse floor map.",
      savePermissionError:
        "You do not have permission to change this floor map. Ask an administrator for warehouse edit and floor-map management access.",
      imageRequired: "Upload a floor-plan image first.",
      imageDecodeError:
        "The selected image could not be decoded. Choose a valid PNG, JPEG, or WebP file.",
      rackRequired: "Select a rack before drawing.",
      mappingTooSmall: "Drag over the complete rack. Click-sized markers cannot be saved.",
      locationsLink: "Manage racks",
      readOnlyTitle: "Read-only floor map",
      readOnlyDescription: "You can view this map, but you do not have permission to change it.",
      noMapConfigured: "No map has been configured for this floor.",
    },
    warehouseForm: {
      createTitle: "Create New Warehouse",
      editTitle: "Edit Warehouse",
      createDescription: "Fill in the warehouse details below to create a new warehouse",
      editDescription: "Update the warehouse information below",
      codeLabel: "Warehouse Code *",
      nameLabel: "Warehouse Name *",
      descriptionLabel: "Description",
      locationInformation: "Location Information",
      contactInformation: "Contact Information",
      addressLabel: "Address",
      cityLabel: "City",
      stateLabel: "State/Province",
      postalCodeLabel: "Postal Code",
      countryLabel: "Country",
      phoneLabel: "Phone",
      emailLabel: "Email",
      activeStatusLabel: "Active Status",
      activeStatusDescription: "Set whether this warehouse is active and available for use",
      codePlaceholder: "WH-001",
      namePlaceholder: "Enter warehouse name",
      descriptionPlaceholder: "Enter description",
      addressPlaceholder: "Street address",
      cityPlaceholder: "City",
      statePlaceholder: "State or Province",
      postalCodePlaceholder: "Postal code",
      countryPlaceholder: "Country",
      phonePlaceholder: "+1 234 567 8900",
      emailPlaceholder: "warehouse@example.com",
      saving: "Saving...",
      createAction: "Create Warehouse",
      updateAction: "Update Warehouse",
      createSuccess: "Warehouse created successfully",
      updateSuccess: "Warehouse updated successfully",
      createError: "Failed to create warehouse",
      updateError: "Failed to update warehouse",
      codeConflictError: "This warehouse code is already in use.",
      notFoundError: "This warehouse is not available in the active business unit.",
      contextRequiredError: "Select a business unit before managing warehouses.",
      missingCompany: "User company information not available",
    },
    warehouseValidation: {
      codeRequired: "Warehouse code is required",
      codeMax: "Warehouse code must be less than 50 characters",
      codeFormat: "Warehouse code must contain only uppercase letters, numbers, and hyphens",
      nameRequired: "Warehouse name is required",
      nameMax: "Warehouse name must be less than 200 characters",
      descriptionMax: "Description must be less than 1000 characters",
      addressMax: "Address must be less than 500 characters",
      cityMax: "City must be less than 100 characters",
      stateMax: "State must be less than 100 characters",
      postalCodeMax: "Postal code must be less than 20 characters",
      countryMax: "Country must be less than 100 characters",
      phoneMax: "Phone must be less than 50 characters",
      emailInvalid: "Invalid email address",
      emailMax: "Email must be less than 255 characters",
    },
    dashboardPage: {
      goodMorning: "Good morning",
      goodAfternoon: "Good afternoon",
      goodEvening: "Good evening",
      greetingWithName: "{greeting}, {name}!",
      greetingWithoutName: "{greeting}!",
      updatedAt: "Updated {time}",
      refresh: "Refresh",
      refreshing: "Refreshing",
      loadErrorTitle: "The dashboard didn't load",
      loadError: "Check your connection, then try again.",
      refreshError: "Couldn't refresh. Showing data from {time}.",
      retry: "Try Again",
      summaryLabel: "Today at a glance",
      toPick: "To Pick",
      toPickHint: "Pick lists open",
      incomingShipments: "Incoming Shipments",
      incomingShipmentsHint: "In transit or awaiting receipt",
      stockRequests: "Stock Requests",
      stockRequestsHint: "Submitted or approved",
      urgentCount: "{count} urgent",
      allClearTitle: "Nothing waiting on you",
      allClearDescription: "No pick lists, deliveries or stock requests are open.",
    },
    warehouseDashboard: {
      operationalQueue: "Operational Queue",
      queueLabel: "Queue",
      pickListTab: "Pick Lists",
      incomingTab: "Incoming",
      requestsTab: "Stock Requests",
      requestsTabShort: "Requests",
      noItemsToPick: "No pick lists are open",
      noIncomingDeliveries: "No deliveries are on the way",
      noPendingRequests: "No stock requests are waiting",
      documentColumn: "Document",
      priorityColumn: "Priority",
      statusColumn: "Status",
      createdByColumn: "Created By",
      supplierColumn: "Supplier",
      requestedByColumn: "Requested By",
      itemsColumn: "Items",
      createdColumn: "Created",
      etaColumn: "ETA",
      requiredColumn: "Required",
      actionColumn: "Action",
      open: "Open",
      itemsCount: "{count} items",
      shownCount: "{shown} of {total} shown",
      viewAllPickLists: "View All Pick Lists",
      viewAllLoadLists: "View All Load Lists",
      viewAllStockRequests: "View All Stock Requests",
      today: "Today",
      lateDate: "Late · {date}",
      noEta: "No ETA",
      unknownUser: "Unknown",
      unknownSupplier: "Unknown supplier",
      status_pending: "Pending",
      status_in_progress: "In Progress",
      status_paused: "Paused",
      status_in_transit: "In Transit",
      status_receiving: "Receiving",
      status_submitted: "Submitted",
      status_approved: "Approved",
      status_other: "Other",
      priority_high: "High",
      priority_urgent: "Urgent",
      stockAttention: "Stock Attention",
      outOfStock: "Out of Stock",
      belowReorder: "Below Reorder Level",
      noOutOfStockItems: "No items are out of stock",
      noLowStockItems: "No items are below their reorder level",
      reorderAt: "Reorder at {qty}",
      viewAllInventory: "View All Inventory",
      recentStockMovements: "Recent Stock Movements",
      noRecentStockMovements: "No recent stock movements",
      movementType_in: "Stock In",
      movementType_out: "Stock Out",
      movementType_transfer: "Transfer",
      movementType_adjustment: "Adjustment",
      movementType_other: "Movement",
      justNow: "Just now",
      minutesAgo: "{count} min ago",
      hoursAgo: "{count} hr ago",
    },
    operationsOverview: {
      title: "Operations Overview",
      rangeLabel: "Date range",
      range7: "Last 7 Days",
      range14: "Last 14 Days",
      range30: "Last 30 Days",
      loadErrorTitle: "The overview didn't load",
      loadError: "Check your connection, then try again.",
      retry: "Try Again",
      showTable: "Show Table",
      showChart: "Show Chart",
      dateColumn: "Date",
      movementsTitle: "Stock In vs Stock Out",
      movementsSubtitle: "Transaction lines per day · last {days} days",
      stockIn: "Stock In",
      stockOut: "Stock Out",
      stockInShort: "In",
      stockOutShort: "Out",
      movementsAria:
        "Stock in and stock out transaction lines per day for the last {days} days: {inTotal} in, {outTotal} out.",
      healthTitle: "Stock Health",
      healthSubtitle: "Stocked items in this business unit · now",
      itemsLabel: "items",
      inStock: "In Stock",
      belowReorder: "Below Reorder",
      outOfStock: "Out of Stock",
      fullyReserved: "Fully Reserved",
      healthAria:
        "Stock health of {total} items: {inStock} in stock, {belowReorder} below reorder level, {fullyReserved} fully reserved, {outOfStock} out of stock.",
      arrivalsTitle: "Expected Arrivals",
      arrivalsSubtitle: "Load lists by ETA · next 14 days",
      overdueCount: "{count} Overdue",
      arrivalsColumn: "Arrivals",
      arrivalsAria:
        "Expected load list arrivals for the next 14 days: {total} in total, {overdue} overdue.",
      pipelineTitle: "Inbound Pipeline",
      pipelineSubtitle: "Open load lists by stage · {total} total",
      stage_confirmed: "Confirmed",
      stage_in_transit: "In Transit",
      stage_arrived: "Arrived",
      stage_receiving: "Receiving",
      stage_pending_approval: "Pending Approval",
      workAgeTitle: "Open Work by Age",
      workAgeSubtitle: "Days since created · now",
      workAgeLegend: "Age buckets",
      age_under1: "Under 1 Day",
      age_1to3: "1–3 Days",
      age_4to7: "4–7 Days",
      age_over7: "Over 7 Days",
      workPickLists: "Pick Lists",
      workStockRequests: "Stock Requests",
      workIncoming: "Incoming",
      workAgeAria:
        "{label}: {under1} under 1 day, {d1to3} 1 to 3 days, {d4to7} 4 to 7 days, {over7} over 7 days.",
      expiringTitle: "Expiring Soon",
      expiringSubtitle: "Stocked batches expiring in the next 90 days, soonest first",
      expiredCount: "{count} expired",
      withinSevenDays: "{count} within 7 days",
      itemColumn: "Item",
      batchColumn: "Batch",
      warehouseColumn: "Warehouse",
      onHandColumn: "On Hand",
      expiresColumn: "Expires",
      statusColumn: "Status",
      expiresToday: "Expires today",
      daysLeft: "{count, plural, one {# day left} other {# days left}}",
      expiresOn: "Expires {date}",
      noExpiringBatches: "No batches expire in the next 90 days",
      openReports: "Open Reports",
      slowTitle: "Slow-Moving Stock",
      slowSubtitle: "No movement in 90+ days, oldest first",
      slowItemsLabel: "items with stock on hand",
      noSlowMoving: "Every stocked item moved in the last 90 days",
      daysIdle: "{count, plural, one {# day} other {# days}}",
      neverMoved: "No movements",
      noArrivals: "No load lists are due in the next 14 days",
      noInbound: "No open load lists",
      noOpenWork: "No open pick lists, stock requests or incoming shipments",
    },
    notificationsPage: {
      title: "Notifications",
      subtitle: "Stay updated on important events.",
      filter: "Filter",
      all: "All",
      unread: "Unread",
      empty: "No notifications found.",
      emptyMenu: "No notifications yet.",
      new: "New",
      markAsRead: "Mark as read",
      viewAll: "View all",
      reorderTitle: "Reorder alert",
      reorderCriticalTitle: "Critical reorder alert",
      reorderStockoutTitle: "Stockout alert",
      reorderStockoutMessage:
        "{itemName} has {availableStock} units available across all warehouses.",
      reorderBelowPointMessage:
        "{itemName} has {availableStock} units available across all warehouses, below the reorder point of {reorderPoint}.",
      reorderFallbackMessage:
        "Available inventory across all warehouses is below its reorder point.",
    },
    userMenu: {
      myProfile: "My Profile",
      myPreferences: "My Preferences",
      changePassword: "Change Password",
      logOut: "Log out",
      signingOut: "Signing out…",
      farewell: "See you soon",
      farewellNamed: "See you soon, {name}",
    },
    profilePage: {
      title: "My Profile",
      subtitle: "View your account details and update your personal information",
      loadErrorTitle: "Unable To Load Profile",
      loadError: "Your profile could not be loaded. Refresh the page to try again.",
      accountTitle: "Account",
      accountDescription: "Sign-in details managed by your administrator",
      username: "Username",
      email: "Email",
      company: "Company",
      memberSince: "Member Since",
      lastLogin: "Last Login",
      notAvailable: "Not available",
      personalTitle: "Personal Information",
      personalDescription: "Update the name and phone number shown to your team",
      firstName: "First Name",
      lastName: "Last Name",
      phone: "Phone",
      saveChanges: "Save Changes",
      saveSuccess: "Profile updated",
      saveError: "Your profile could not be saved. Please try again.",
      firstNameRequired: "First name is required",
      firstNameTooLong: "First name must be 100 characters or less",
      lastNameTooLong: "Last name must be 100 characters or less",
      phoneTooLong: "Phone must be 50 characters or less",
      rolesTitle: "Roles",
      rolesDescription: "Roles assigned to you and the business units they apply to",
      allBusinessUnits: "All Business Units",
      noRoles: "No roles are assigned to you yet.",
    },
    changePasswordPage: {
      title: "Change Password",
      subtitle: "Update the password you use to sign in",
      formTitle: "New Password",
      formDescription:
        "Enter your current password, then choose a new one. Other signed-in devices will be signed out.",
      currentPassword: "Current Password",
      newPassword: "New Password",
      confirmPassword: "Confirm New Password",
      newPasswordHint: "Use at least {min} characters.",
      submit: "Change Password",
      saveSuccess: "Password changed",
      currentPasswordRequired: "Current password is required",
      newPasswordTooShort: "New password must be at least {min} characters",
      newPasswordTooLong: "New password must be {max} characters or less",
      confirmPasswordMismatch: "Passwords do not match",
      errorInvalidInput: "Check the password fields and try again.",
      errorCurrentIncorrect: "Current password is incorrect",
      errorSamePassword: "New password must be different from your current password",
      errorWeakPassword:
        "New password is too weak. Use a longer password with a mix of characters.",
      errorRateLimited: "Too many attempts. Wait a few minutes and try again.",
      errorUnavailable: "Your password could not be changed. Please try again.",
    },
    preferencesPage: {
      title: "My Preferences",
      subtitle: "Customize your application preferences and display settings",
      displayTitle: "Display",
      displayDescription: "Customize how the application looks and feels",
    },
    fontSizeSettings: {
      title: "Font Size",
      description: "Adjust the text size throughout the application",
      size_small: "Small",
      size_medium: "Medium",
      size_large: "Large",
      size_extraLarge: "Extra Large",
      preview: "Preview: This is how text will appear at the selected size.",
    },
    accessDeniedPage: {
      title: "Access Denied",
      resourceNeedAll: "You need permission to access all of the following resources: {resources}",
      resourceNeedOne:
        "You need permission to access at least one of the following resources: {resources}",
      resourceNeedView: "You need view permission for {resource}",
      noPermission: "You do not have permission to access this resource",
      supportMessage:
        "If you believe this is an error, please contact your system administrator to request access.",
      goBack: "Go Back",
      goHome: "Go to Home",
      logout: "Logout",
      loading: "Loading...",
      errorCode: "Error Code: 403 - Forbidden",
    },
    sessionInvalidDialog: {
      title: "Your session has ended",
      description:
        "For your security, your session is no longer valid. Please sign in again to continue.",
      action: "Return to sign in",
      redirecting: "Signing out...",
    },
    chartOfAccountsPage: {
      title: "Chart of Accounts",
      subtitle: "Manage your general ledger accounts",
      newAccount: "New Account",
      searchPlaceholder: "Search by account number or name...",
      accountType: "Account Type",
      allTypes: "All Types",
      allStatus: "All Status",
      totalAccounts: "Total Accounts",
      assets: "Assets",
      liabilities: "Liabilities",
      revenue: "Revenue",
      accountNumber: "Account Number",
      accountName: "Account Name",
      type: "Type",
      level: "Level",
      system: "System",
      systemAccount: "System",
      loading: "Loading accounts...",
      empty: "No accounts found",
      unknown: "Unknown",
      viewActions: "Actions",
      active: "Active",
      inactive: "Inactive",
      asset: "Asset",
      liability: "Liability",
      equity: "Equity",
      expense: "Expense",
      cogs: "COGS",
    },
    journalsPage: {
      title: "Journal Entries",
      subtitle: "View and manage general ledger journal entries",
      newJournalEntry: "New Journal Entry",
      searchPlaceholder: "Search by journal code, description, or reference...",
      source: "Source",
      allSources: "All Sources",
      totalEntries: "Total Entries",
      posted: "Posted",
      draft: "Draft",
      totalDebits: "Total Debits",
      journalCode: "Journal Code",
      date: "Date",
      reference: "Reference",
      debit: "Debit",
      credit: "Credit",
      loading: "Loading journals...",
      empty: "No journal entries found",
      viewJournalEntry: "View journal entry",
      printJournalEntry: "Print journal entry",
      ar: "AR",
      ap: "AP",
      inventory: "Inventory",
      manual: "Manual",
    },
    journalEntryFormDialog: {
      loadAccountsError: "Failed to load accounts",
      minLinesError: "Journal entry must have at least 2 lines",
      unbalancedError: "Journal entry is not balanced",
      unbalancedDescription: "Debits: {debits}, Credits: {credits}",
      accountRequiredError: "All lines must have an account selected",
      debitCreditRequiredError: "Journal entry must have both debits and credits",
      createError: "Failed to create journal entry",
      createSuccess: "Journal entry created successfully",
      createSuccessDescription: "Journal Code: {journalCode}",
      title: "New Manual Journal Entry",
      description: "Create a manual journal entry with debit and credit lines",
      postingDate: "Posting Date",
      referenceCode: "Reference Code",
      referencePlaceholder: "e.g., REF-001",
      descriptionLabel: "Description",
      descriptionPlaceholder: "Enter description",
      journalLines: "Journal Lines",
      addLine: "Add Line",
      account: "Account",
      selectAccount: "Select account",
      lineDescriptionPlaceholder: "Line description",
      debit: "Debit",
      credit: "Credit",
      totals: "Totals",
      totalDebit: "Total Debit",
      totalCredit: "Total Credit",
      difference: "Difference",
      balanced: "Balanced",
      notBalanced: "Not Balanced",
      creating: "Creating...",
      createAction: "Create Journal Entry",
    },
    journalEntryViewDialog: {
      postError: "Failed to post journal entry",
      postSuccess: "Journal entry posted successfully",
      postSuccessDescription: "{journalCode} has been posted to the General Ledger",
      title: "Journal Entry: {journalCode}",
      noDescription: "No description",
      postingDate: "Posting Date",
      sourceModule: "Source Module",
      referenceCode: "Reference Code",
      postedAt: "Posted At",
      journalLines: "Journal Lines",
      lineNumber: "Line #",
      account: "Account",
      descriptionLabel: "Description",
      debit: "Debit",
      credit: "Credit",
      totals: "Totals:",
      balanced: "Balanced",
      outOfBalance: "Out of Balance",
      difference: "Difference: {amount}",
      createdAt: "Created At",
      lastUpdated: "Last Updated",
      posting: "Posting...",
      postToGl: "Post to GL",
    },
    generalLedgerPage: {
      title: "General Ledger",
      subtitle: "View detailed account transactions",
      export: "Export",
      print: "Print",
      account: "Account",
      selectAccount: "Select account...",
      fromDate: "From Date",
      toDate: "To Date",
      loading: "Loading...",
      viewLedger: "View Ledger",
      openingBalance: "Opening Balance",
      closingBalance: "Closing Balance",
      totalDebits: "Total Debits",
      totalCredits: "Total Credits",
      netChange: "Net Change",
      date: "Date",
      journalCode: "Journal Code",
      descriptionLabel: "Description",
      source: "Source",
      reference: "Reference",
      debit: "Debit",
      credit: "Credit",
      balance: "Balance",
      noTransactions: "No transactions found for the selected period",
      notAvailable: "-",
    },
    trialBalancePage: {
      title: "Trial Balance",
      subtitle: "Verify that debits equal credits",
      export: "Export",
      print: "Print",
      asOfDate: "As of Date",
      loading: "Loading...",
      generateReport: "Generate Report",
      asOf: "As of",
      balanced: "Balanced",
      notBalanced: "Not Balanced",
      totalDebits: "Total Debits",
      totalCredits: "Total Credits",
      difference: "Difference",
      accountNumber: "Account Number",
      accountName: "Account Name",
      type: "Type",
      debit: "Debit",
      credit: "Credit",
      noActivity: "No account activity found for the selected period",
      total: "Total",
      notAvailable: "-",
    },
    adminUsersPage: {
      title: "User Management",
      subtitle: "Manage users and assign roles",
      searchPlaceholder: "Search users by email, username, or name...",
      all: "All",
      active: "Active",
      inactive: "Inactive",
      user: "User",
      username: "Username",
      created: "Created",
      loadError: "Error loading users. Please try again.",
      emptyTitle: "No users found",
      emptyDescription: "Try adjusting your search or filters.",
      manageRoles: "Manage Roles",
      viewPermissions: "View Permissions",
      deactivate: "Deactivate",
      activate: "Activate",
      statusUpdatedActive: "User {email} activated",
      statusUpdatedInactive: "User {email} deactivated",
      statusUpdateError: "Failed to update user status",
    },
    adminActivityLogsPage: {
      title: "Activity Logs",
      subtitle: "Review user activity and system access events",
      searchPlaceholder: "Search activity, actor, or entity...",
      timeRange: "Time range",
      today: "Today",
      yesterday: "Yesterday",
      last7Days: "Last 7 days",
      last30Days: "Last 30 days",
      customRange: "Custom",
      startDate: "Start date",
      endDate: "End date",
      outcome: "Outcome",
      source: "Source",
      allOutcomes: "All outcomes",
      allSources: "All sources",
      succeeded: "Succeeded",
      failed: "Failed",
      web: "Web",
      mobile: "Mobile",
      tablet: "Tablet",
      api: "API",
      system: "System",
      applyFilters: "Apply filters",
      resetFilters: "Reset filters",
      time: "Time",
      activity: "Activity",
      actor: "Actor",
      resource: "Resource",
      loadError: "Error loading activity logs. Please try again.",
      emptyTitle: "No activity found",
      emptyDescription: "Try adjusting the date range or filters.",
      unknownActor: "Unknown actor",
      noStatus: "No status",
    },
    adminUserRolesDialog: {
      title: "Manage Roles - {name}",
      description:
        "Assigning a role grants access to that business unit. Removing the final role revokes its access.",
      currentRoles: "Current Roles",
      noRoles: "No roles assigned yet",
      unknownBusinessUnit: "Unknown Business Unit",
      assignNewRole: "Assign New Role",
      role: "Role",
      businessUnit: "Business Unit",
      selectRole: "Select role",
      selectBusinessUnit: "Select business unit",
      system: "System",
      assignRole: "Assign Role",
      assigning: "Assigning...",
      selectRoleAndBusinessUnit: "Please select both a role and business unit",
      roleAssignedSuccess: "Role assigned and business unit access granted",
      roleAssignedError: "Failed to assign role",
      roleAlreadyAssignedError: "This user already has that role in the selected business unit.",
      roleManagementForbiddenError:
        "You do not have permission to manage roles for the selected business unit.",
      roleSelectionStaleError:
        "The selected user, role, or business unit is no longer available. Refresh and try again.",
      roleAssignmentMissingError: "This role assignment has already been removed.",
      roleRemovedSuccess: "Role removed and business unit access updated",
      roleRemovedError: "Failed to remove role",
    },
    adminUserPermissionsDialog: {
      title: "Effective Permissions - {name}",
      description: "Aggregated permissions from all roles assigned to this user",
      activePermissions: "{count} active permissions",
      searchPlaceholder: "Search permissions by resource...",
      noSearchResults: 'No permissions match your search "{query}"',
      noPermissions: "This user has no permissions assigned.",
      resource: "Resource",
      showingSummary: "Showing {filtered} of {total} permissions",
    },
    adminRolesPage: {
      title: "Role Management",
      subtitle: "Manage roles and their permissions",
      createRole: "Create Role",
      searchPlaceholder: "Search roles by name or description...",
      role: "Role",
      type: "Type",
      created: "Created",
      loadError: "Error loading roles. Please try again.",
      emptyTitle: "No roles found",
      emptyDescription: "Try adjusting your search terms.",
      noDescription: "No description",
      system: "System",
      custom: "Custom",
      permissions: "Permissions",
      cannotDeleteSystemRoles: "Cannot delete system roles",
      roleDeletedSuccess: 'Role "{name}" deleted successfully',
      roleDeletedError: "Failed to delete role",
      deleteTitle: "Are you sure?",
      deleteDescription:
        'This will permanently delete the role "{name}". This action cannot be undone.',
      deleting: "Deleting...",
    },
    adminRolePermissionsDialog: {
      title: "Manage Permissions - {name}",
      description:
        "Select permissions and customize which actions this role can perform for each resource.",
      systemRole: "System Role",
      searchPlaceholder: "Search permissions by resource or description...",
      noSearchResults: 'No permissions match your search "{query}"',
      noPermissionsInSystem: "No permissions found in the system.",
      available: "Available:",
      assignedSummary: "{assigned} of {total} permissions assigned",
      shownSummary: "({count} shown)",
      saving: "Saving...",
      saveChanges: "Save Changes",
      permissionsUpdatedSuccess: "Permissions updated successfully",
      permissionsUpdatedError: "Failed to update permissions",
      viewPermissionRequiredError:
        "Enable View before assigning other actions or granular permissions.",
      additionalCapabilities: "Additional Capabilities",
      moduleAccessDescription: "Module access and related granular controls",
      permissionCount: "{count, plural, one {# permission} other {# permissions}}",
      actionUnavailable: "{action} not available",
      modules: {
        deliveryNotes: "Delivery Notes",
        pickLists: "Pick Lists",
      },
      capabilities: {
        receiveDeliveryNotes: "Receive Delivery Notes",
        receiveDeliveryNotesDescription:
          "Allows starting, recording, reviewing, and submitting delivery note receiving.",
        startGrnReceiving: "Start GRN Receiving",
        startGrnReceivingDescription:
          "Allows transitioning a draft GRN and its linked arrived load list into receiving.",
        confirmGrnReceiving: "Confirm GRN Receiving",
        confirmGrnReceivingDescription:
          "Allows confirming a submitted GRN and completing its linked load list receipt.",
        linkStockRequisitions: "Link Stock Requisitions",
        linkStockRequisitionsDescription:
          "Allows adding and removing stock-requisition links on draft or confirmed load lists.",
        markLoadListInTransit: "Mark Load List In Transit",
        markLoadListInTransitDescription:
          "Allows moving a confirmed load list into transit and updating in-transit inventory.",
        markLoadListArrived: "Mark Load List Arrived",
        markLoadListArrivedDescription:
          "Allows marking an in-transit load list as arrived and creating its linked GRN.",
        viewAssignedPickLists: "View Only Assigned Pick Lists",
        viewAssignedPickListsDescription:
          "When enabled, shows only pick lists assigned to the current user. When disabled, shows all pick lists in the current business unit.",
        printBatchQr: "Print Item Batch QR Codes",
        printBatchQrDescription:
          "Allows printing item batch-location QR labels from an item's Locations tab.",
        viewCustomerSpecialPrices: "View Customer Special Prices",
        viewCustomerSpecialPricesDescription: "Allows viewing customer-specific item-tier prices.",
        manageCustomerSpecialPrices: "Manage Customer Special Prices",
        manageCustomerSpecialPricesDescription:
          "Allows creating, editing, and deactivating customer-specific item-tier prices.",
        manageWarehouseFloorMap: "Manage Warehouse Floor Map",
        manageWarehouseFloorMapDescription:
          "Allows uploading floor-plan images and changing rack mappings when Warehouse edit access is also granted.",
      },
    },
    adminCreateRoleDialog: {
      title: "Create New Role",
      description: "Create a new role with optional permissions copied from an existing role",
      roleName: "Role Name",
      roleNamePlaceholder: "e.g., Warehouse Manager",
      descriptionLabel: "Description",
      descriptionPlaceholder: "Describe the role's purpose and responsibilities",
      copyPermissionsFrom: "Copy Permissions From (Optional)",
      selectRolePlaceholder: "Select a role to copy permissions from",
      system: "(System)",
      copySummary: 'Will copy {count} permissions from "{name}"',
      creating: "Creating...",
      createRole: "Create Role",
      roleNameRequired: "Role name is required",
      roleCreatedSuccess: 'Role "{name}" created successfully',
      roleCreatedWithCopySuccess: 'Role "{name}" created with permissions copied from "{source}"',
      roleCreateError: "Failed to create role",
    },
    adminEditRoleDialog: {
      title: "Edit Role",
      description: "Update the role name and description",
      roleName: "Role Name",
      roleNamePlaceholder: "e.g., Warehouse Manager",
      descriptionLabel: "Description",
      descriptionPlaceholder: "Describe the role's purpose and responsibilities",
      updating: "Updating...",
      updateRole: "Update Role",
      roleNameRequired: "Role name is required",
      roleUpdatedSuccess: 'Role "{name}" updated successfully',
      roleUpdateError: "Failed to update role",
    },
    adminSettings: {
      layout: {
        backToSettings: "Back to Settings",
      },
      index: {
        title: "Settings",
        subtitle: "Configure system-wide settings and preferences",
        companyTitle: "Company Information",
        companyDescription: "Company details and generated code padding",
        businessUnitTitle: "Business Unit Settings",
        businessUnitDescription: "Configure settings specific to your business unit",
        financialTitle: "Financial Settings",
        financialDescription: "Configure tax rates, payment terms, and invoice settings",
        inventoryTitle: "Inventory Settings",
        inventoryDescription: "Set stock thresholds, valuation methods, and unit preferences",
        posTitle: "POS Settings",
        posDescription: "Configure point of sale, receipts, and payment options",
        workflowTitle: "Workflow Settings",
        workflowDescription: "Manage approval workflows and automation rules",
        integrationTitle: "Integration Settings",
        integrationDescription: "Configure API keys, webhooks, and third-party integrations",
        securityTitle: "Security & Access",
        securityDescription: "Set password policies, session timeouts, and security options",
      },
      pages: {
        errorTitle: "Error",
        yourBusinessUnit: "your business unit",
        noBusinessUnitSelectedTitle: "No Business Unit Selected",
        noBusinessUnitSelectedDescription:
          "Please select a business unit to configure its settings.",
        companyTitle: "Company Information",
        companyDescription:
          "Manage company details, contact information, and generated code padding",
        companyLoadError: "Failed to load company settings",
        businessUnitTitle: "Business Unit Settings",
        businessUnitDescription: "Configure settings specific to {name}",
        businessUnitLoadError: "Failed to load business unit settings",
        financialTitle: "Financial Settings",
        financialDescription: "Configure tax rates, payment terms, and invoice settings",
        financialLoadError: "Failed to load financial settings",
        inventoryTitle: "Inventory Settings",
        inventoryDescription: "Configure stock thresholds, valuation methods, and tracking options",
        inventoryLoadError: "Failed to load inventory settings",
        posTitle: "POS Settings",
        posDescription: "Configure point of sale, receipts, and payment options",
        posLoadError: "Failed to load POS settings",
        workflowTitle: "Workflow Settings",
        workflowDescription: "Configure approval workflows and automation rules",
        workflowLoadError: "Failed to load workflow settings",
        integrationTitle: "Integration Settings",
        integrationDescription: "Configure API keys, webhooks, and third-party integrations",
        integrationLoadError: "Failed to load integration settings",
        securityTitle: "Security & Access",
        securityDescription: "Configure password policies, session timeouts, and security options",
        securityLoadError: "Failed to load security settings",
      },
      common: {
        saveChanges: "Save Changes",
      },
      generatedCodePadding: {
        title: "Generated Code Padding",
        description:
          "Set the minimum number of digits for new codes across all business units. Choose 1 for no leading zeros.",
        documentDigits: "Document code digits",
        warehouseLocationDigits: "Digits per warehouse location level",
        example: "Example: {example}",
        changeWarning: "Changing the code format affects new codes across all business units.",
        save: "Save Code Padding",
        confirmTitle: "Confirm Code Padding",
        confirmDescription:
          "New codes will use the selected widths and continue from the current sequence.",
        digitChange: "{previous, number} to {next, number}",
        apply: "Apply Code Padding",
        applying: "Applying Code Padding…",
        saveSuccess: "Generated code padding saved",
        saveError: "Could not save code padding. Try again.",
        invalidPadding:
          "Choose 1 to {documentMax} digits for document codes and 1 to {locationMax} digits per warehouse location level.",
      },
      companyForm: {
        saveSuccess: "Company settings updated successfully",
        saveError: "Failed to update company settings",
        basicInformationTitle: "Basic Information",
        basicInformationDescription: "Core company details and identification",
        companyCode: "Company Code",
        companyCodePlaceholder: "ABC123",
        companyName: "Company Name *",
        companyNamePlaceholder: "My Company Ltd.",
        legalName: "Legal Name",
        legalNamePlaceholder: "My Company Limited",
        taxId: "Tax ID",
        taxIdPlaceholder: "123-45-6789",
        contactInformationTitle: "Contact Information",
        contactInformationDescription: "Primary contact details for the company",
        email: "Email",
        emailPlaceholder: "contact@company.com",
        phone: "Phone",
        phonePlaceholder: "+1 (234) 567-8900",
        addressTitle: "Address",
        addressDescription: "Company physical address",
        addressLine1: "Address Line 1",
        addressLine1Placeholder: "123 Main Street",
        addressLine2: "Address Line 2",
        addressLine2Placeholder: "Suite 100",
        city: "City",
        cityPlaceholder: "New York",
        state: "State",
        statePlaceholder: "NY",
        postalCode: "Postal Code",
        postalCodePlaceholder: "10001",
        country: "Country",
        countryPlaceholder: "USA",
        preferencesTitle: "Preferences",
        preferencesDescription: "Company-wide preferences and settings",
        currencyCode: "Currency Code",
        currencyCodePlaceholder: "USD",
        activeStatus: "Active Status",
        activeStatusDescription: "Enable or disable the company",
      },
      businessUnitForm: {
        saveSuccess: "Business unit settings updated successfully",
        saveError: "Failed to update business unit settings",
        monday: "Monday",
        tuesday: "Tuesday",
        wednesday: "Wednesday",
        thursday: "Thursday",
        friday: "Friday",
        saturday: "Saturday",
        sunday: "Sunday",
        identityTitle: "Business Unit Identity",
        identityDescription: "Customize how this business unit appears in the system",
        displayName: "Display Name",
        displayNamePlaceholder: "NYC Downtown Store",
        displayNameDescription: "Overrides BU name in the UI",
        shortCode: "Short Code",
        shortCodePlaceholder: "NYC-DT",
        shortCodeDescription: "For receipts and internal use",
        localContactTitle: "Local Contact Information",
        localContactDescription: "Contact details specific to this business unit",
        localEmail: "Local Email",
        localEmailPlaceholder: "nyc.downtown@company.com",
        localPhone: "Local Phone",
        localPhonePlaceholder: "+1 (555) 123-4567",
        managerName: "Manager Name",
        managerNamePlaceholder: "John Smith",
        physicalLocationTitle: "Physical Location",
        physicalLocationDescription: "Business unit's physical address",
        addressLine1: "Address Line 1",
        addressLine1Placeholder: "456 Broadway",
        addressLine2: "Address Line 2",
        addressLine2Placeholder: "Floor 2",
        city: "City",
        cityPlaceholder: "New York",
        state: "State",
        statePlaceholder: "NY",
        postalCode: "Postal Code",
        postalCodePlaceholder: "10013",
        country: "Country",
        countryPlaceholder: "USA",
        operatingHoursTitle: "Operating Hours",
        operatingHoursDescription: "Set business hours for this location",
        openingTime: "Opening Time",
        closingTime: "Closing Time",
        daysOpen: "Days Open",
        timezone: "Timezone",
        timezonePlaceholder: "America/New_York",
        timezoneDescription: "Defaults to company timezone if not set",
        timezoneInvalid:
          "Enter a valid timezone name, such as Asia/Manila, or leave this field blank.",
        receiptCustomizationTitle: "Receipt Customization",
        receiptCustomizationDescription: "Customize receipts for this business unit",
        receiptHeader: "Receipt Header",
        receiptHeaderPlaceholder: "NYC Downtown Store\n456 Broadway, Floor 2\nNew York, NY 10013",
        receiptHeaderDescription: "Text to appear at the top of receipts",
        receiptFooter: "Receipt Footer",
        receiptFooterPlaceholder: "Thank you for shopping with us!",
        receiptFooterDescription: "Text to appear at the bottom of receipts",
      },
      financialForm: {
        saveSuccess: "Financial settings updated successfully",
        saveError: "Failed to update financial settings",
        taxSettingsTitle: "Tax Settings",
        taxSettingsDescription: "Configure default tax rates and calculations",
        defaultTaxRate: "Default Tax Rate (%)",
        defaultTaxRateDescription: "Applied to invoices by default",
        autoCalculateTax: "Auto Calculate Tax",
        autoCalculateTaxDescription: "Automatically calculate tax on transactions",
        paymentTermsTitle: "Payment Terms & Fiscal Year",
        paymentTermsDescription: "Configure payment defaults and fiscal year settings",
        defaultPaymentTerms: "Default Payment Terms (Days)",
        defaultPaymentTermsDescription: "Net payment due in days",
        fiscalYearStart: "Fiscal Year Start (MM-DD)",
        fiscalYearStartPlaceholder: "01-01",
        fiscalYearStartDescription: "Format: MM-DD (e.g., 04-01 for April 1st)",
        invoiceSettingsTitle: "Invoice Settings",
        invoiceSettingsDescription: "Configure invoice numbering and prefixes",
        invoicePrefix: "Invoice Prefix",
        invoicePrefixPlaceholder: "INV-",
        invoiceStartNumber: "Invoice Start Number",
        quoteSettingsTitle: "Quote Settings",
        quoteSettingsDescription: "Configure quote numbering and prefixes",
        quotePrefix: "Quote Prefix",
        quotePrefixPlaceholder: "QT-",
        quoteStartNumber: "Quote Start Number",
        creditNoteSettingsTitle: "Credit Note Settings",
        creditNoteSettingsDescription: "Configure credit note numbering prefix",
        creditNotePrefix: "Credit Note Prefix",
        creditNotePrefixPlaceholder: "CN-",
      },
      inventoryForm: {
        saveSuccess: "Inventory settings updated successfully",
        saveError: "Failed to update inventory settings",
        unitSettingsTitle: "Unit Settings",
        unitSettingsDescription: "Configure default units of measure",
        defaultUnitOfMeasure: "Default Unit of Measure",
        defaultUnitOfMeasurePlaceholder: "pcs",
        defaultUnitOfMeasureDescription: "Default UOM for new items",
        stockThresholdTitle: "Stock Threshold Settings",
        stockThresholdDescription: "Configure low stock and critical stock alerts",
        lowStockThreshold: "Low Stock Threshold",
        lowStockThresholdDescription: "Trigger warning at this level",
        criticalStockThreshold: "Critical Stock Threshold",
        criticalStockThresholdDescription: "Trigger critical alert at this level",
        valuationTitle: "Valuation Settings",
        valuationDescription: "Configure inventory valuation method",
        valuationMethod: "Valuation Method",
        valuationMethodPlaceholder: "Select valuation method",
        valuationMethodDescription: "Method used to value inventory",
        defaultPricingTier: "Default Pricing Tier",
        defaultPricingTierPlaceholder: "srp",
        defaultPricingTierDescription:
          "Default tier code used for sales item prices and inventory valuation reports",
        allocationTitle: "Allocation & Stock Settings",
        allocationDescription: "Configure allocation and stock control options",
        autoAllocation: "Auto Allocation",
        autoAllocationDescription: "Automatically allocate stock for orders",
        allowNegativeStock: "Allow Negative Stock",
        allowNegativeStockDescription: "Allow stock levels to go negative",
        pickingPolicyTitle: "Picking Validation",
        pickingPolicyDescription:
          "Control how strictly mobile picking must follow the allocated warehouse and exact storage location",
        pickingPolicy: "Picking Policy",
        pickingPolicyPlaceholder: "Select a picking policy",
        pickingPolicyBatchOnly: "Batch only",
        pickingPolicyBatchAndWarehouse: "Batch and warehouse",
        pickingPolicyBatchAndRack: "Batch, warehouse, and exact location",
        pickingPolicyHelp:
          "The item, batch code, and original received timestamp are always required. A valid alternative source requires confirmation.",
        stockRequisitionDocumentTitle: "Stock Requisition PDF",
        stockRequisitionDocumentDescription:
          "Configure monetary fields shown on printed and downloaded stock requisitions",
        showSrPdfUnitPrice: "Show Unit Price",
        showSrPdfUnitPriceDescription: "Include the Unit Price column in stock requisition PDFs",
        showSrPdfLineTotal: "Show Line Total",
        showSrPdfLineTotalDescription: "Include the line Total column in stock requisition PDFs",
        showSrPdfTotalAmount: "Show Total Amount",
        showSrPdfTotalAmountDescription:
          "Include the document Total Amount row in stock requisition PDFs",
        trackingTitle: "Tracking Settings",
        trackingDescription: "Configure lot numbers, serial numbers, and barcodes",
        trackLotNumbers: "Track Lot Numbers",
        trackLotNumbersDescription: "Enable lot number tracking for items",
        trackSerialNumbers: "Track Serial Numbers",
        trackSerialNumbersDescription: "Enable serial number tracking for items",
        barcodeFormat: "Barcode Format",
        barcodeFormatPlaceholder: "EAN-13, UPC, etc.",
        barcodeFormatDescription: "Preferred barcode format",
      },
      posForm: {
        saveSuccess: "POS settings updated successfully",
        saveError: "Failed to update POS settings",
        receiptSettingsTitle: "Receipt Settings",
        receiptSettingsDescription: "Configure receipt header, footer, and printing options",
        receiptHeader: "Receipt Header",
        receiptHeaderPlaceholder: "Company Name\n123 Main St\nCity, State ZIP",
        receiptHeaderDescription: "Text to appear at the top of receipts",
        receiptFooter: "Receipt Footer",
        receiptFooterPlaceholder: "Thank you for your business!",
        receiptFooterDescription: "Text to appear at the bottom of receipts",
        showLogoOnReceipt: "Show Logo on Receipt",
        showLogoOnReceiptDescription: "Display company logo on printed receipts",
        autoPrintReceipt: "Auto Print Receipt",
        autoPrintReceiptDescription: "Automatically print receipt after sale",
        discountSettingsTitle: "Discount Settings",
        discountSettingsDescription: "Configure discount options and limits",
        allowDiscounts: "Allow Discounts",
        allowDiscountsDescription: "Enable discount functionality in POS",
        maximumDiscount: "Maximum Discount (%)",
        maximumDiscountDescription: "Maximum discount percentage allowed",
        managerApprovalThreshold: "Manager Approval Threshold",
        managerApprovalThresholdDescription:
          "Require manager approval for discounts above this amount",
        paymentSettingsTitle: "Payment Settings",
        paymentSettingsDescription: "Configure payment and cash drawer options",
        cashDrawerEnabled: "Cash Drawer Enabled",
        cashDrawerEnabledDescription: "Enable cash drawer functionality",
        defaultPaymentMethod: "Default Payment Method",
        defaultPaymentMethodPlaceholder: "cash",
        defaultPaymentMethodDescription: "Default payment method for POS transactions",
      },
      integrationForm: {
        saveSuccess: "Integration settings updated successfully",
        saveError: "Failed to update integration settings",
        apiSettingsTitle: "API Settings",
        apiSettingsDescription: "Configure API access for external integrations",
        enableApi: "Enable API",
        enableApiDescription: "Allow external systems to access the API",
        webhookSettingsTitle: "Webhook Settings",
        webhookSettingsDescription: "Configure webhooks for real-time event notifications",
        webhookUrl: "Webhook URL",
        webhookUrlPlaceholder: "https://example.com/webhook",
        webhookUrlDescription: "URL to receive webhook notifications",
        webhookSecret: "Webhook Secret",
        webhookSecretPlaceholder: "Enter webhook secret",
        webhookSecretDescription: "Secret key for webhook signature verification",
        accountingIntegrationTitle: "Accounting Integration",
        accountingIntegrationDescription: "Connect with accounting software",
        accountingSoftware: "Accounting Software",
        accountingSoftwarePlaceholder: "Select accounting software",
        accountingSoftwareDescription: "Select your accounting software integration",
        enableSync: "Enable Sync",
        enableSyncDescription: "Automatically sync data with accounting software",
        ecommerceIntegrationTitle: "E-commerce Integration",
        ecommerceIntegrationDescription: "Connect with e-commerce platforms",
        ecommercePlatform: "E-commerce Platform",
        ecommercePlatformPlaceholder: "Shopify, WooCommerce, etc.",
        ecommercePlatformDescription: "Name of your e-commerce platform",
      },
      securityForm: {
        saveSuccess: "Security settings updated successfully",
        saveError: "Failed to update security settings",
        sessionSettingsTitle: "Session Settings",
        sessionSettingsDescription: "Configure user session timeout",
        sessionTimeout: "Session Timeout (Minutes)",
        sessionTimeoutDescription: "User will be logged out after this period of inactivity",
        passwordPolicyTitle: "Password Policy",
        passwordPolicyDescription: "Configure password requirements and complexity",
        minimumPasswordLength: "Minimum Password Length",
        minimumPasswordLengthDescription: "Minimum number of characters required",
        requireUppercase: "Require Uppercase",
        requireUppercaseDescription: "Password must contain uppercase letters",
        requireLowercase: "Require Lowercase",
        requireLowercaseDescription: "Password must contain lowercase letters",
        requireNumbers: "Require Numbers",
        requireNumbersDescription: "Password must contain numbers",
        requireSpecialCharacters: "Require Special Characters",
        requireSpecialCharactersDescription: "Password must contain special characters",
        authenticationSettingsTitle: "Authentication Settings",
        authenticationSettingsDescription: "Configure MFA and authentication options",
        requireMfa: "Require Multi-Factor Authentication",
        requireMfaDescription: "Enforce MFA for all users",
        loginSecurityTitle: "Login Security",
        loginSecurityDescription: "Configure login attempt limits and lockout settings",
        maxLoginAttempts: "Max Login Attempts",
        maxLoginAttemptsDescription: "Maximum failed login attempts before lockout",
        lockoutDuration: "Lockout Duration (Minutes)",
        lockoutDurationDescription: "Duration of account lockout after failed attempts",
        passwordExpiryTitle: "Password Expiry",
        passwordExpiryDescription: "Configure password expiration settings",
        passwordExpiryDays: "Password Expiry (Days)",
        passwordExpiryDaysDescription: "Number of days before password expires (0 = never)",
      },
      workflowForm: {
        saveSuccess: "Workflow settings updated successfully",
        saveError: "Failed to update workflow settings",
        purchaseOrderApprovalTitle: "Purchase Order Approval",
        purchaseOrderApprovalDescription: "Configure approval workflows for purchase orders",
        requireApproval: "Require Approval",
        purchaseOrderRequireApprovalDescription:
          "Purchase orders require approval before processing",
        approvalThreshold: "Approval Threshold",
        purchaseOrderApprovalThresholdDescription: "Require approval for PO above this amount",
        autoApproveBelow: "Auto-Approve Below",
        autoApproveBelowDescription: "Automatically approve PO below this amount",
        stockRequestApprovalTitle: "Stock Transfer Approval",
        stockRequestApprovalDescription: "Configure approval workflows for stock transfers",
        stockRequestRequireApprovalDescription:
          "Stock transfers require approval before processing",
        stockRequestApprovalThresholdDescription:
          "Require approval for stock transfers above this value",
        deliveryNoteApprovalTitle: "Delivery Note Approval",
        deliveryNoteApprovalDescription: "Configure approval workflows for delivery notes",
        deliveryNoteRequireApprovalDescription: "Delivery notes require approval before processing",
        notificationSettingsTitle: "Notification Settings",
        notificationSettingsDescription: "Configure email notifications for workflows",
        sendEmailNotifications: "Send Email Notifications",
        sendEmailNotificationsDescription: "Send email notifications for workflow events",
        notificationEmail: "Notification Email",
        notificationEmailPlaceholder: "notifications@company.com",
        notificationEmailDescription: "Email address to receive workflow notifications",
      },
    },
    salesPage: {
      title: "Sales Management",
      subtitle: "Manage customers, orders, quotations, and invoices",
      totalCustomers: "Total Customers",
      totalCustomersDescription: "Active customer accounts",
      totalRevenue: "Total Revenue",
      totalRevenueDescription: "This month",
      outstandingCredit: "Outstanding Credit",
      outstandingCreditDescription: "Customer balances",
      pendingOrders: "Pending Orders",
      pendingOrdersDescription: "Awaiting fulfillment",
      quickAccess: "Quick Access",
      pointOfSale: "Point of Sale",
      pointOfSaleDescription: "Quick checkout for walk-in customers",
      customers: "Customers",
      customersDescription: "Manage customer accounts",
      quotations: "Quotations",
      quotationsDescription: "Create and manage quotations",
      salesOrders: "Sales Orders",
      salesOrdersDescription: "Process sales orders",
      invoices: "Invoices",
      invoicesDescription: "Generate and track invoices",
      goTo: "Go to",
    },
    customersPage: {
      title: "Customer Master",
      subtitle: "Manage your customer accounts",
      createCustomer: "Create Customer",
      searchPlaceholder: "Search customers...",
      typePlaceholder: "Type",
      allTypes: "All Types",
      customer: "Customer",
      contact: "Contact",
      location: "Location",
      creditLimit: "Credit Limit",
      balance: "Balance",
      typeCompany: "Company",
      typeGovernment: "Government",
      typeIndividual: "Individual",
      loadError: "Error loading customers. Please try again.",
      empty: "No customers found. Create your first customer to get started.",
      deleteTitle: "Delete Customer",
      deleteDescription: "Are you sure you want to delete this customer?",
      deleteDescriptionWithName:
        'Are you sure you want to delete "{name}"? This action cannot be undone.',
      deleteSuccess: "Customer deleted successfully",
      deleteError: "Failed to delete customer",
    },
    customerSpecialPrices: {
      tab: "Special Prices",
      title: "Customer Special Prices",
      description: "Override configured item price tiers for this customer.",
      addPrice: "Add Special Price",
      searchPlaceholder: "Search by item code or name...",
      allStatuses: "All statuses",
      item: "Item",
      tier: "Price Tier",
      specialPrice: "Special Price",
      effectivePeriod: "Effective Period",
      status: "Status",
      active: "Active",
      inactive: "Inactive",
      noEndDate: "No end date",
      emptyTitle: "No special prices",
      emptyDescription: "Add an item-tier price override for this customer.",
      loadError: "Failed to load customer special prices.",
      createTitle: "Add Customer Special Price",
      editTitle: "Edit Customer Special Price",
      createDescription: "Choose an item tier and set the customer's special price.",
      editDescription: "Update the price, dates, or active status. Item and tier remain fixed.",
      selectItem: "Select item",
      searchItems: "Search items...",
      noItems: "No items found",
      selectTier: "Select price tier",
      price: "Price",
      currency: "Currency",
      effectiveFrom: "Effective From",
      effectiveTo: "Effective To",
      activePrice: "Active price",
      itemRequired: "Item is required",
      tierRequired: "Price tier is required",
      priceRequired: "Price is required",
      priceMinimum: "Price cannot be negative",
      effectiveFromRequired: "Effective start date is required",
      invalidDateRange: "Effective end date must be on or after the start date",
      standardPrice: "Standard: {price}",
      createSuccess: "Customer special price created",
      updateSuccess: "Customer special price updated",
      saveError: "Failed to save customer special price",
      deleteTitle: "Delete Customer Special Price",
      deleteDescription: "Delete the {tier} price for {item}?",
      deleteSuccess: "Customer special price deleted",
      deleteError: "Failed to delete customer special price",
      saving: "Saving...",
    },
    customerForm: {
      editTitle: "Edit Customer",
      createTitle: "Create New Customer",
      editDescription: "Update the customer information below",
      createDescription: "Fill in the customer details below to create a new customer",
      generalTab: "General",
      billingTab: "Billing",
      shippingTab: "Shipping",
      paymentTab: "Payment",
      termsTab: "Terms",
      customerCode: "Customer Code",
      customerCodePlaceholder: "CUST-001",
      customerType: "Customer Type",
      selectType: "Select type",
      typeIndividual: "Individual",
      typeCompany: "Company",
      typeGovernment: "Government",
      customerName: "Customer Name",
      customerNamePlaceholder: "Enter customer name",
      email: "Email",
      emailPlaceholder: "customer@email.com",
      phone: "Phone",
      phonePlaceholder: "+1-555-0000",
      mobile: "Mobile",
      mobilePlaceholder: "+1-555-0001",
      website: "Website",
      websitePlaceholder: "www.customer.com",
      taxId: "Tax ID",
      taxIdPlaceholder: "TAX-12345678",
      contactPersonOptional: "Contact Person (Optional)",
      name: "Name",
      contactNamePlaceholder: "John Doe",
      contactEmailPlaceholder: "john@email.com",
      contactPhonePlaceholder: "+1-555-0002",
      address: "Address",
      addressPlaceholder: "Street address",
      city: "City",
      cityPlaceholder: "City",
      state: "State",
      statePlaceholder: "State",
      postalCode: "Postal Code",
      postalCodePlaceholder: "Postal code",
      country: "Country",
      selectCountry: "Select country",
      sameAsBilling: "Same as billing address",
      paymentTerms: "Payment Terms",
      selectPaymentTerms: "Select payment terms",
      paymentCash: "Cash",
      paymentDueOnReceipt: "Due on Receipt",
      paymentNet30: "Net 30",
      paymentNet60: "Net 60",
      paymentNet90: "Net 90",
      paymentCod: "Cash on Delivery",
      creditLimit: "Credit Limit",
      creditLimitPlaceholder: "0.00",
      notes: "Notes",
      notesPlaceholder: "Additional notes",
      activeCustomer: "Active Customer",
      missingCompany: "User company information not available",
      createSuccess: "Customer created successfully",
      updateSuccess: "Customer updated successfully",
      createError: "Failed to create customer",
      updateError: "Failed to update customer",
      saving: "Saving...",
      updateCustomer: "Update Customer",
      createCustomer: "Create Customer",
    },
    customerValidation: {
      customerCodeRequired: "Customer code is required",
      customerCodeFormat: "Code must contain only uppercase letters, numbers, and hyphens",
      customerNameRequired: "Customer name is required",
      invalidEmail: "Invalid email address",
      phoneRequired: "Phone is required",
      billingAddressRequired: "Billing address is required",
      billingCityRequired: "Billing city is required",
      billingStateRequired: "Billing state is required",
      billingPostalCodeRequired: "Billing postal code is required",
      billingCountryRequired: "Billing country is required",
      shippingAddressRequired: "Shipping address is required",
      shippingCityRequired: "Shipping city is required",
      shippingStateRequired: "Shipping state is required",
      shippingPostalCodeRequired: "Shipping postal code is required",
      shippingCountryRequired: "Shipping country is required",
      creditLimitMin: "Credit limit must be 0 or greater",
    },
    employeesPage: {
      title: "Sales Employees",
      subtitle: "Manage sales agents, territories, and commission rates",
      addEmployee: "Add Employee",
      totalEmployees: "Total Employees",
      activeEmployees: "{count} active",
      avgCommissionRate: "Avg Commission Rate",
      avgCommissionRateDescription: "Across all employees",
      territoriesCovered: "Territories Covered",
      territoriesCoveredDescription: "Unique locations",
      employees: "Employees",
      employeesDescription: "View and manage sales employees",
      searchPlaceholder: "Search by name, code, or email...",
      firstName: "First Name",
      lastName: "Last Name",
      role: "Role",
      commissionRate: "Commission Rate",
      territories: "Territories",
      noEmployeesFound: "No employees found",
      noTerritories: "No territories",
      moreCount: "+{count} more",
      manageTerritories: "Territories",
      showingEmployees: "Showing {from} to {to} of {total} employees",
      previous: "Previous",
      next: "Next",
      pageOf: "Page {page} of {totalPages}",
      salesAgent: "Sales Agent",
      salesManager: "Sales Manager",
      territoryManager: "Territory Manager",
    },
    employeeForm: {
      createTitle: "Add New Employee",
      editTitle: "Edit Employee",
      createDescription: "Create a new sales employee account",
      editDescription: "Update employee information",
      employeeCode: "Employee Code",
      employeeCodePlaceholder: "EMP-001",
      role: "Role",
      selectRole: "Select role",
      firstName: "First Name",
      firstNamePlaceholder: "John",
      lastName: "Last Name",
      lastNamePlaceholder: "Doe",
      email: "Email",
      emailPlaceholder: "john@example.com",
      phone: "Phone",
      phonePlaceholder: "+63 912 345 6789",
      commissionRate: "Commission Rate (%)",
      commissionRatePlaceholder: "5.00",
      commissionRateDescription: "Percentage of sales this employee will earn as commission",
      activeStatus: "Active Status",
      activeStatusDescription: "Inactive employees cannot be assigned to new invoices",
      creatingSuccess: "Employee created successfully",
      updatingSuccess: "Employee updated successfully",
      saveError: "Failed to save employee",
      createAction: "Create Employee",
      saveChanges: "Save Changes",
      creating: "Creating...",
      employeeCodeRequired: "Employee code is required",
      firstNameRequired: "First name is required",
      lastNameRequired: "Last name is required",
      invalidEmail: "Invalid email address",
      commissionRateRange: "Commission rate must be between 0 and 100",
    },
    territoryManagementDialog: {
      title: "Manage Territories",
      description: "Assign territories to {name} ({code})",
      assignedTerritories: "Assigned Territories",
      addTerritory: "Add Territory",
      noTerritories: "No territories assigned yet",
      noTerritoriesDescription: 'Click "Add Territory" to assign one',
      primary: "Primary",
      removePrimary: "Remove Primary",
      setAsPrimary: "Set as Primary",
      city: "City",
      selectCity: "Select city",
      regionState: "Region/State",
      selectRegion: "Select region",
      primaryTerritory: "Primary Territory",
      primaryTerritoryDescription: "Primary territory is used for auto-assignment",
      territoryAssignedSuccess: "Territory assigned successfully",
      territoryAssignError: "Failed to add territory",
      territoryRemovedSuccess: "Territory removed successfully",
      territoryRemoveError: "Failed to remove territory",
      territoryPrimaryAdded: "Territory set as primary",
      territoryPrimaryRemoved: "Territory removed from primary",
      territoryPrimaryError: "Failed to update territory",
      cityRequired: "City is required",
      regionStateRequired: "Region/State is required",
    },
    salesOrdersPage: {
      title: "Sales Orders",
      subtitle: "Process and manage customer orders",
      createOrder: "Create Order",
      searchPlaceholder: "Search orders...",
      orderNumber: "Order #",
      customer: "Customer",
      orderDate: "Order Date",
      expectedDelivery: "Expected Delivery",
      amount: "Amount",
      loadError: "Error loading sales orders. Please try again.",
      empty: "No sales orders found. Create your first order to get started.",
      fromQuotation: "From {number}",
      overdue: "Overdue",
      itemsCount: "{count} items",
      confirm: "Confirm",
      invoice: "Invoice",
      createJobOrder: "Create Job Order",
      viewJobOrder: "View Job Order",
      moreActions: "More actions",
      cancelOrder: "Cancel Order",
      cancelTitle: "Cancel Sales Order",
      cancelDescription:
        "Cancel sales order {number}? Linked quotation line fulfillment will be released. Invoiced orders cannot be cancelled.",
      cancelling: "Cancelling...",
      confirmCancel: "Yes, cancel",
      selectWarehouseTitle: "Select Warehouse",
      selectWarehouseDescription:
        "Choose the warehouse from which stock will be deducted for this invoice.",
      reservedWarehouseTitle: "Reserved Warehouse",
      reservedWarehouseDescription:
        "Inventory will be deducted from the warehouse reserved when this sales order was confirmed.",
      selectConfirmationWarehouseDescription:
        "Choose the warehouse that will reserve inventory for this sales order.",
      selectWarehouse: "Select a warehouse",
      selectLocationOptional: "Select a location (optional)",
      selectWarehouseFirst: "Select warehouse first",
      converting: "Converting...",
      confirming: "Confirming...",
      creatingJobOrder: "Creating...",
      createInvoice: "Create Invoice",
      invoiceCreated: "Sales order converted to invoice successfully",
      invoiceCreateFailed: "Failed to convert the sales order to an invoice. Try again.",
      draft: "Draft",
      confirmed: "Confirmed",
      inProgress: "In Progress",
      shipped: "Shipped",
      delivered: "Delivered",
      invoiced: "Invoiced",
      cancelled: "Cancelled",
    },
    frameJobOrdersPage: {
      title: "Job Orders",
      subtitle: "Track and manage production job requests",
      printJo: "Print JO",
    },
    frameJobOrderDetailsPage: {
      backToJobOrders: "Back to job orders",
      productionSent: "{code} sent to production",
      productionFailed: "Failed to push job order to production",
      requisitionLoadFailed: "Could not load the job requisition. Please try again.",
      retryRequisition: "Retry",
      materialRequest: {
        title: "Production Materials",
        description:
          "Request materials first, reserve them on approval, and deduct stock only when issued to production.",
        warehouse: "Issuing warehouse",
        requested: "Requested",
        approved: "Approved",
        issued: "Issued",
        material: "Material",
        requestQuantity: "Requested quantity",
        issuedQuantity: "Issued quantity",
        statusDraft: "Draft",
        statusApproved: "Reserved",
        statusIssued: "Issued",
        emptyDescription: "Choose the warehouse that will issue this job's materials.",
        noStockManagedMaterials: "This job has no outstanding stock-managed materials.",
        create: "Create Material Request",
        creating: "Creating...",
        approve: "Approve and Reserve",
        approving: "Reserving...",
        issue: "Issue to Production",
        issuing: "Issuing...",
        cancel: "Cancel Request",
        dialogTitle: "Create Production Material Request",
        dialogDescription:
          "Selecting a warehouse records the request only. Stock is checked and reserved when the request is approved.",
      },
      success: {
        create: "Production material request created.",
        approve: "Materials reserved for production.",
        issue: "Materials issued and inventory deducted.",
        cancel: "Production material request cancelled.",
      },
      errors: {
        invalid: "Choose a valid material request action.",
        unauthorized: "Sign in again to manage production material requests.",
        contextInvalid: "Select a valid business unit and try again.",
        permissionDenied: "You do not have permission to manage production material requests.",
        warehouseRequired: "Select the warehouse that will issue the production materials.",
        warehouseInvalid: "Select an active warehouse in the job order business unit.",
        jobNotFound: "This job order is no longer available.",
        jobClosed: "Materials cannot be requested for a completed or cancelled job order.",
        activeExists: "This job order already has an active production material request.",
        noOutstandingMaterials: "All stock-managed materials have already been issued.",
        materialUnavailable:
          "A required material is inactive, deleted, or unavailable to this company. Reactivate it or correct the job materials before creating a request.",
        tooLarge: "This job order has too many material lines for one request.",
        notFound: "Create a production material request before continuing.",
        statusChanged: "The material request changed. Refresh the job order and try again.",
        stockUnavailable: "One or more materials are not stocked in the selected warehouse.",
        insufficientStock: "The selected warehouse does not have enough available stock.",
        reservationMissing: "The reservation is incomplete. Cancel and recreate the request.",
        failed: "The production material request could not be updated.",
      },
    },
    salesOrderForm: {
      customerRequired: "Customer is required",
      orderDateRequired: "Order date is required",
      expectedDeliveryDateRequired: "Expected delivery date is required",
      addLineItemRequired: "Please add at least one line item",
      createdSuccess: "Sales order created successfully.",
      updatedSuccess: "Sales order updated successfully.",
      saveFailed: "Could not save the sales order. Try again.",
      saveValidationFailed:
        "Review the order dates and item details, including quantities and frame-size selections, then try again.",
      saveForbidden: "You do not have permission to save this sales order.",
      saveNotFound: "This sales order could not be found.",
      saveNotEditable: "Only draft sales orders can be edited.",
      saveCustomerInvalid: "Select a valid customer and try again.",
      saveQuotationLineInvalid:
        "A selected quotation line is no longer available. Remove it or select it again.",
      saveQuotationFrameInvalid:
        "A selected frame size no longer belongs to this quotation line. Select the line again.",
      saveFrameSourceRequired: "Frame configurations can only be added from an accepted quotation.",
      saveFrameSizeInvalid: "Review the frame sizes and try again.",
      saveFrameQuantityExceedsRemaining:
        "A frame-size quantity exceeds the quantity remaining on the quotation.",
      saveFrameQuantityMismatch: "The frame-size quantities must equal the line quantity.",
      back: "Back",
      editTitle: "Edit Sales Order",
      createTitle: "Create New Sales Order",
      editDescription: "Update sales order details and line items.",
      createDescription: "Fill in the sales order details and add line items.",
      generalTab: "General",
      lineItemsTab: "Line Items ({count})",
      shippingTab: "Shipping",
      termsTab: "Terms & Notes",
      customer: "Customer",
      searchCustomer: "Search customer...",
      customerSearchPlaceholder: "Search by code or name...",
      noCustomerFound: "No customer found.",
      orderDate: "Order Date",
      expectedDelivery: "Expected Delivery",
      lineItemsTitle: "Line Items",
      lineItemsDescription: "Manage products or services in this order",
      addItem: "Add Item",
      addFromQuotation: "Add from Quotation",
      addInventoryItem: "Add Inventory Item",
      fromQuotation: "From quotation {quotationNumber}",
      quotationPickerTitle: "Add from customer quotations",
      quotationPickerDescription:
        "Select an accepted or partially ordered quotation line for this customer.",
      quotationPickerSearch: "Search quotation number, item code, or item name...",
      quotationPickerEmpty: "No available quotation lines found.",
      previous: "Previous",
      pageNumber: "Page {page}",
      next: "Next",
      noItems: "No items added yet.",
      noItemsDescription: 'Click "Add Item" to get started.',
      inventoryWarning:
        "Requested quantity exceeds available stock. You can still create the order.",
      qty: "Qty",
      unit: "Unit",
      price: "Selling Price",
      discountPct: "Disc %",
      taxPct: "Tax %",
      totals: "Totals",
      subtotal: "Subtotal",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      address: "Address",
      addressPlaceholder: "Street address",
      city: "City",
      cityPlaceholder: "City",
      stateProvince: "State/Province",
      statePlaceholder: "State",
      postalCode: "Postal Code",
      postalCodePlaceholder: "Postal code",
      country: "Country",
      countryPlaceholder: "Country",
      paymentTerms: "Payment Terms",
      internalNotes: "Internal Notes",
      saving: "Saving...",
      updateOrder: "Update Order",
      createOrder: "Create Order",
    },
    salesOrderLineItemDialog: {
      quotationPricingUnavailable:
        "The source quotation pricing is unavailable. Reload the order and try again.",
      itemRequired: "Select an item.",
      uomRequired: "Select a unit of measure.",
      quantityRequired: "Quantity must be greater than zero.",
      unitPriceRequired: "Unit price cannot be negative.",
      sizeQuantityExceedsRemaining:
        "One or more size quantities exceed what remains on the quotation.",
      quantityExceedsRemaining: "Quantity exceeds what remains on the quotation.",
      quotationTitle: "Set order quantity",
      quotationDescription:
        "Quotation details are read-only. Enter only the quantity to order now.",
      editTitle: "Edit line item",
      createTitle: "Add inventory item",
      editDescription: "Update this inventory line item.",
      createDescription: "Select an inventory item and enter its order details.",
      searchItem: "Search item...",
      itemSearchPlaceholder: "Search by code or name...",
      noItemFound: "No item found.",
      description: "Description",
      orderQuantity: "Order quantity",
      quantity: "Quantity",
      unit: "Unit",
      inventoryWarning:
        "Requested {requested} {uom}; only {available} {uom} is currently available.",
      pricingTier: "Pricing tier",
      selectPricingTier: "Select pricing tier",
      unitPrice: "Unit price",
      lineTotal: "Line total",
      discountRate: "Discount %",
      taxRate: "Tax %",
      updateItem: "Update item",
      addItem: "Add item",
      fromQuotation: "From quotation",
      sizeColumn: "Size",
      quotedRemainingColumn: "Quoted / remaining",
      orderQuantityColumn: "Order qty",
      amountColumn: "Amount",
      quotedOverRemaining: "{quoted} / {remaining}",
      framesOrdered: "Frames ordered",
      subtotal: "Subtotal",
      discountFigure: "Discount",
      taxFigure: "Tax",
      remainingOnQuotation: "Remaining on quotation: {remaining}",
      componentCount: "{count, plural, one {# component} other {# components}}",
    },
    salesOrderViewDialog: {
      title: "Sales Order Details",
      description: "Order #{number}",
      customerInformation: "Customer Information",
      name: "Name",
      email: "Email",
      quotation: "Quotation",
      orderDetails: "Order Details",
      orderDate: "Order Date",
      expectedDelivery: "Expected Delivery",
      deliveryAddress: "Delivery Address",
      lineItems: "Line Items",
      itemDescription: "Description",
      production: "Production",
      notRequired: "Not required",
      quantity: "Quantity",
      fulfilled: "Fulfilled",
      unit: "Unit",
      unitPrice: "Selling Price",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      subtotal: "Subtotal",
      totalAmount: "Total Amount",
      paymentSummary: "Payment Summary",
      totalInvoiced: "Total Invoiced",
      totalPaid: "Total Paid",
      balanceDue: "Balance Due",
      payments: "Payments ({count})",
      invoiceTotalSummary: "Total: {total} | Paid: {paid} | Due: {due}",
      ref: "Ref",
      termsConditions: "Terms & Conditions",
      notes: "Notes",
      generatingPdf: "Generating PDF...",
      downloadPdf: "Download PDF",
      preparingPrint: "Preparing Print...",
      printOrder: "Print Order",
      draft: "Draft",
      confirmed: "Confirmed",
      inProgress: "In Progress",
      shipped: "Shipped",
      delivered: "Delivered",
      invoiced: "Invoiced",
      cancelled: "Cancelled",
      sent: "Sent",
      partiallyPaid: "Partially Paid",
      paid: "Paid",
      overdue: "Overdue",
    },
    quotationsPage: {
      title: "Quotations",
      subtitle: "Create and manage sales quotations",
      createQuotation: "Create Quotation",
      searchPlaceholder: "Search quotations...",
      quotationNumber: "Quotation #",
      date: "Date",
      validUntil: "Valid Until",
      amount: "Amount",
      loadError: "Error loading quotations. Please try again.",
      empty: "No quotations found. Create your first quotation to get started.",
      expiringSoon: "Expiring Soon",
      itemsCount: "{count} items",
      createSalesOrder: "Create Sales Order",
      changeStatus: "Change Status",
      markAsSent: "Mark as Sent",
      markAsAccepted: "Mark as Accepted",
      markAsRejected: "Mark as Rejected",
      convertToOrder: "Convert to Order",
      converted: "Converted",
      convertTitle: "Convert Quotation to Sales Order",
      convertDescription: "Convert every item in quotation {number} into one draft sales order?",
      convertWillLabel: "This will:",
      convertBulletCreateOrder: "Create one draft sales order for the same customer",
      convertBulletCopyItems: "Copy every line item and every quoted frame size",
      convertBulletStatus: 'Update the quotation status to "Ordered"',
      convertBulletLink: "Preserve quoted prices, discounts, taxes, and source links",
      convertDraftHint: "You can review the draft sales order before confirming it.",
      converting: "Converting...",
      convertAction: "Convert to Sales Order",
      convertSuccess: "Sales order {number} created from the quotation.",
      convertNotFound: "The quotation is no longer available.",
      convertNotAccepted: "Only an accepted quotation can be converted.",
      convertAlreadyOrdered:
        "Part of this quotation is already ordered. Use Create Sales Order to choose the remaining quantities.",
      convertWrongBusinessUnit: "Switch to the quotation's business unit and try again.",
      convertChanged: "The quotation changed. Review it, then try again.",
      convertForbidden: "You do not have permission to create sales orders.",
      convertFailed: "The quotation could not be converted. Try again.",
      draft: "Draft",
      sent: "Sent",
      accepted: "Accepted",
      partiallyOrdered: "Partially Ordered",
      rejected: "Rejected",
      expired: "Expired",
      ordered: "Ordered",
    },
    quotationForm: {
      frameServiceItemMissing:
        "The Chop & Join / Framing reference items are missing. Seed them before quoting framing work.",
      chopJoinLine: "Chop & join",
      framingLine: "Framing",
      customerRequired: "Customer is required",
      quotationDateRequired: "Quotation date is required",
      validUntilRequired: "Valid until date is required",
      addLineItemRequired: "Please add at least one line item",
      editTitle: "Edit Quotation",
      createTitle: "Create New Quotation",
      editDescription: "Update quotation details and line items.",
      createDescription: "Fill in the quotation details and add line items.",
      loadError: "Failed to load quotation.",
      notEditable: "Only Draft or Sent quotations can be edited.",
      updated: "Quotation updated successfully.",
      updatedAndReturnedToDraft: "Quotation updated and returned to Draft.",
      created: "Quotation created successfully.",
      saveError: "Failed to save quotation.",
      generalTab: "General",
      lineItemsTab: "Line Items ({count})",
      termsTab: "Terms & Notes",
      customer: "Customer",
      selectCustomer: "Select a customer",
      quotationDate: "Quotation Date",
      validUntil: "Valid Until",
      dateReceived: "Date Received",
      dueDate: "Due Date",
      paymentTerms: "Payment terms",
      paymentTerm: {
        cash: "Cash",
        due_on_receipt: "Due on receipt",
        net_30: "Net 30",
        net_60: "Net 60",
        net_90: "Net 90",
        cod: "Cash on delivery",
      },
      lineItemsTitle: "Line Items",
      lineItemsDescription: "Manage products or services in this quotation",
      lineTypeRawMaterial: "Raw material",
      lineTypeRawMaterialHint: "Sell stock as-is — item, quantity, price.",
      lineTypeChopJoin: "Chop & join",
      lineTypeChopJoinHint: "Billed per part — each material prints its own line.",
      lineTypeFraming: "Framing",
      lineTypeFramingHint: "Billed per finished frame — parts stay internal.",
      addItem: "Add Item",
      noItems: "No items added yet.",
      noItemsDescription: 'Click "Add Item" to get started.',
      qty: "Qty",
      unit: "Unit",
      price: "Selling Price",
      discountPct: "Discount",
      taxPct: "Tax %",
      totals: "Totals",
      subtotal: "Subtotal",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      termsConditions: "Terms & Conditions",
      internalNotes: "Internal Notes",
      saving: "Saving...",
      updateQuotation: "Update Quotation",
      createQuotation: "Create Quotation",
    },
    quotationLineItemDialog: {
      basicInformation: "Basic Information",
      pricingAndTotals: "Pricing & Totals",
      orderSummary: "Order Summary",
      itemRequired: "Item is required",
      quantityRequired: "Quantity must be greater than 0",
      unitPriceRequired: "Selling price cannot be negative",
      uomRequired: "Unit of measure is required",
      editTitle: "Edit Line Item",
      createTitle: "Add Line Item",
      editDescription: "Update the line item details.",
      createDescription: "Fill in the details for the new line item.",
      item: "Item",
      searchItem: "Search item...",
      itemSearchPlaceholder: "Search by code or name...",
      noItemFound: "No item found.",
      inventoryWarning:
        "Requested quantity {requested} exceeds available stock {available} {uom}. You can still save this line item.",
      description: "Description",
      quantity: "Quantity",
      pricingTier: "Selling Price",
      selectPricingTier: "Select selling price",
      unitPrice: "Selling Price",
      discountRate: "Discount %",
      taxRate: "Tax Rate %",
      subtotal: "Subtotal",
      discount: "Discount",
      tax: "Tax",
      lineTotal: "Line Total",
      updateItem: "Update Item",
      addItem: "Add Item",
    },
    frameJobOrderToasts: {
      created: "Job order created successfully",
      createFailed: "Failed to create the job order. Try again.",
      createdMultiple: "{count} job orders created: {codes}",
      framing: "Framing",
      chopJoin: "Chop & join",
    },
    frameComponentsDialog: {
      sectionTitle: {
        matting: "Matting",
        glazing: "Glass",
        backing: "Backing & fitting",
      },
      backingType: {
        mdf: "MDF",
        plywood: "Plywood",
        sintra: "Sintra board",
        foam: "Foam board",
      },
      board: "Board",
      fittingHardware: "Fitting hardware",
      glazingType: {
        clear: "With Glass",
        double: "With Double Glass",
        acrylic: "With Acrylic",
        non_glare: "With Non Glare",
        octagon: "With Octagon Glass",
      },
      sheetsFixed: "Only double glass uses more than one pane.",
      thickness: "Thickness",
      title: "Frame components",
      subtitle: "Artwork {length}″ × {width}″ · {count} cuts",
      backingAndFitting: "Backing & fitting",
      applyToFrame: "Apply to frame",
      topOpening: "Top opening",
      mattingAmount: "Matting amount",
      glazingAmount: "Glass amount",
      backingAndFittingAmount: "Backing & fitting amount",
      allBoardsClear: "All boards clear their sheet sizes.",
    },
    quotationAcceptance: {
      title: "Record acceptance",
      lede: "Accepting {number} commits materials and bench time, so the shop keeps a record of who agreed and how.",
      thisQuotation: "this quotation",
      acceptedBy: "Accepted by",
      acceptedByPlaceholder: "Name of the person who agreed",
      channel: "Accepted through",
      channelPlaceholder: "Choose a channel",
      channels: {
        messenger: "Messenger",
        viber: "Viber",
        sms: "SMS",
        email: "Email",
        phone: "Phone call",
        in_person: "In person",
        other: "Other",
      },
      waiver: "Signed waiver",
      waiverHint:
        "A photo of the signed printout, a screenshot of their message, or both. JPEG, PNG, WebP or PDF, up to 10MB each.",
      addFiles: "Attach files",
      uploading: "Uploading…",
      removeFile: "Remove {name}",
      tooLarge: "{name} is larger than 10MB.",
      uploadFailed: "Could not upload the file. Please try again.",
      cancel: "Cancel",
      confirm: "Confirm acceptance",
      confirming: "Confirming…",
    },
    frameSizesDialog: {
      sizes: "Sizes",
      addSize: "Add size",
      noSizes: "Add the first frame on this line",
      ghostDimensions: "—″ × —″",
      configureSize: "Configure this size",
      removeSize: "Remove this size",
      lineTotal: "Line total",
      discountAmount: "Discount amount",
      beforeDiscount: "Before discount",
      sizeCount: "{count} size(s) on this line",
      previewPending: "The preview and job requisition appear once you add a size.",
    },
    frameAttachments: {
      title: "Attachments",
      lede: "Reference files for this size — an artwork photo, a frame sketch. These are not billed.",
      empty: "No files yet.",
      addFiles: "Add files",
      uploading: "Uploading…",
      accepted: "JPG, PNG, WebP or PDF, up to 10 MB each.",
      remove: "Remove this file",
      download: "Download",
      previewFile: "Preview {name}",
      close: "Close",
      cancel: "Cancel",
      apply: "Done",
      tooLarge: "That file is larger than 10 MB.",
      uploadFailed: "Could not upload that file. Try again.",
      previewUnavailable: "Preview unavailable.",
      cannotEmbed: "This file cannot be shown here. Use Download to open it.",
      position: "{current} of {total}",
      rowLabel: "Attachments",
      rowEmpty: "None",
      rowCount: "{count} file(s)",
      configure: "Manage attachments",
    },
    framingDocuments: {
      artworkSize: "Artwork",
      matSize: "Mat cut",
      generatedDocument: "Generated document",
      live: "Live",
      requisition: "Job requisition",
      cutList: "Cut list",
      instructions: "Additional instructions",
      itemsReceived: "Items received",
      itemsReceivedHeading: "Received from customer",
      wholeJob: "whole job",
      itemsReceivedHint: "Free text. Check against this when handing the work back.",
      attachments: "Attachments",
      requisitionTitle: "Chop and Join / Job Requisition Form",
      shopLine: "Glass, Frames & Mouldings",
      customer: "Customer:",
      address: "Address:",
      noAddress: "No address on file",
      autoGenerated: "Auto-generated",
      print: "Print",
      printing: "Preparing print…",
      downloadPdf: "Download PDF",
      preparing: "Preparing…",
      popupBlocked: "Allow pop-ups for this site to print.",
      documentActionFailed: "Could not prepare the document. Please try again.",
      transactionNo: "Transaction No.",
      actualQty: "Actual Qty",
      qty: "Qty.",
      unit: "Unit",
      articleDescription: "Article / Description",
      totalCuts: "Total cuts",
      totalSales: "Total sales",
      preparedBy: "Prepared by",
      receivedBy: "Received by / Date",
      cutListTitle: "Production cut list",
      material: "Material",
      spec: "Spec",
      perCut: "Per cut",
      total: "Total",
      allClear: "All materials clear their sheet sizes.",
    },
    quotationViewDialog: {
      title: "Quotation Details",
      description: "Quotation #{number}",
      previewTitle: "Quotation Preview",
      previewDescription: "Review {number} before printing or downloading.",
      previewUnavailable: "The quotation preview is not available yet.",
      previewFrameTitle: "Quotation {number}",
      customerInformation: "Customer Information",
      name: "Name",
      email: "Email",
      salesOrder: "Sales Order",
      quotationDetails: "Quotation Details",
      quotationDate: "Quotation Date",
      validUntil: "Valid Until",
      paymentTerms: "Payment Terms",
      acceptedBy: "Accepted by",
      billingAddress: "Billing Address",
      lineItems: "Line Items",
      item: "Item",
      qty: "Qty",
      descriptionColumn: "Description",
      quantity: "Quantity",
      fulfilled: "Fulfilled",
      unit: "Unit",
      unitPrice: "Selling Price",
      discountRate: "Disc.",
      amount: "Amount",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      subtotal: "Subtotal",
      totalAmount: "Total Amount",
      termsConditions: "Terms & Conditions",
      notes: "Notes",
      printPreview: "Print preview",
      edit: "Edit",
      close: "Close",
      draft: "Draft",
      sent: "Sent",
      accepted: "Accepted",
      partiallyOrdered: "Partially Ordered",
      rejected: "Rejected",
      expired: "Expired",
      ordered: "Ordered",
      lineDetails: "Line item details",
      showLineDetails: "Show line item details",
      hideLineDetails: "Hide line item details",
      noLineItems: "No quotation line items recorded.",
    },
    invoicesPage: {
      title: "Invoices",
      subtitle: "Create and manage sales invoices",
      createInvoice: "Create Invoice",
      searchPlaceholder: "Search invoices...",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      invoiceNumber: "Invoice #",
      customer: "Customer",
      invoiceDate: "Invoice Date",
      dueDate: "Due Date",
      amount: "Amount",
      paid: "Paid",
      due: "Due",
      status: "Status",
      actions: "Actions",
      loadError: "Error loading invoices. Please try again.",
      empty: "No invoices found. Create your first invoice to get started.",
      fromSalesOrder: "From {number}",
      overdue: "Overdue",
      itemsCount: "{count} {count, plural, one {item} other {items}}",
      view: "View",
      printInvoice: "Print Invoice",
      edit: "Edit",
      sendToCustomer: "Send to Customer",
      deleteInvoice: "Delete Invoice",
      recordPayment: "Record Payment",
      cancelInvoice: "Cancel Invoice",
      sendTitle: "Send Invoice to Customer",
      sendDescription: "Are you sure you want to send invoice {invoiceNumber} to {customerName}?",
      sendDescriptionBody:
        'This will update the invoice status to "Sent" and the customer will be able to view and pay the invoice.',
      sending: "Sending...",
      sendAction: "Send Invoice",
      cancel: "Cancel",
      cancelTitle: "Cancel Invoice",
      cancelDescription:
        "Are you sure you want to cancel invoice {invoiceNumber}? This will mark the invoice as cancelled and it cannot be sent or paid. This action cannot be undone.",
      cancelling: "Cancelling...",
      cancelAction: "Cancel Invoice",
      deleteTitle: "Delete Draft Invoice",
      deleteDescription:
        "Are you sure you want to delete invoice {invoiceNumber}? This will permanently delete the draft invoice and all its line items.",
      deleteLinkedSalesOrderNotice:
        'The linked sales order will be reverted back to "Confirmed" status so it can be converted to a new invoice.',
      deleting: "Deleting...",
      deleteAction: "Delete Invoice",
      draft: "Draft",
      sent: "Sent",
      paidStatus: "Paid",
      partiallyPaid: "Partially Paid",
      overdueStatus: "Overdue",
      cancelledStatus: "Cancelled",
      sendSuccess: "Invoice sent successfully",
      sendError: "Failed to send invoice",
      cancelSuccess: "Invoice cancelled",
      cancelError: "Failed to cancel invoice",
      deleteSuccess: "Invoice deleted successfully",
      deleteError: "Failed to delete invoice",
    },
    invoiceForm: {
      customerRequired: "Customer is required",
      invoiceDateRequired: "Invoice date is required",
      dueDateRequired: "Due date is required",
      dueDateAfterInvoiceDate: "Due date must be on or after invoice date",
      addLineItemRequired: "Please add at least one line item",
      missingCustomerDetails: "Selected customer details not found.",
      editTitle: "Edit Invoice",
      createTitle: "Create New Invoice",
      editDescription: "Update invoice details and line items.",
      createDescription: "Fill in the invoice details and add line items.",
      generalTab: "General",
      lineItemsTab: "Line Items ({count})",
      termsTab: "Terms & Notes",
      customer: "Customer",
      selectCustomer: "Select a customer",
      warehouseOptional: "Warehouse (Optional)",
      selectWarehouse: "Select a warehouse (for stock validation)",
      none: "None",
      warehouseHelp: "Select a warehouse to validate and deduct stock when sending",
      location: "Location",
      selectLocation: "Select a location (optional)",
      selectWarehouseFirst: "Select warehouse first",
      invoiceDate: "Invoice Date",
      dueDate: "Due Date",
      lineItemsTitle: "Line Items",
      lineItemsDescription: "Manage products or services in this invoice",
      addItem: "Add Item",
      noItems: "No items added yet.",
      noItemsDescription: 'Click "Add Item" to get started.',
      item: "Item",
      qty: "Qty",
      unit: "Unit",
      price: "Selling Price",
      actions: "Actions",
      discountPct: "Disc %",
      taxPct: "Tax %",
      totals: "Totals",
      subtotal: "Subtotal",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      termsConditions: "Terms & Conditions",
      internalNotes: "Internal Notes",
      cancel: "Cancel",
      saving: "Saving...",
      updateInvoice: "Update Invoice",
      createInvoice: "Create Invoice",
      createSuccess: "Invoice created successfully",
      createError: "Failed to create invoice",
      updateSuccess: "Invoice updated successfully",
      updateError: "Failed to update invoice",
    },
    invoiceLineItemDialog: {
      itemRequired: "Item is required",
      itemCodeRequired: "Item code is required",
      itemNameRequired: "Item name is required",
      quantityRequired: "Quantity must be greater than 0",
      unitPriceRequired: "Selling price must be non-negative",
      discountMin: "Discount cannot be negative",
      discountMax: "Discount cannot exceed 100%",
      taxMin: "Tax rate cannot be negative",
      taxMax: "Tax rate cannot exceed 100%",
      uomRequired: "Unit of measure is required",
      editTitle: "Edit Line Item",
      createTitle: "Add Line Item",
      editDescription: "Update the line item details.",
      createDescription: "Fill in the details for the new line item.",
      item: "Item",
      selectItem: "Select an item",
      description: "Description",
      quantity: "Quantity",
      pricingTier: "Selling Price",
      selectPricingTier: "Select selling price",
      unitPrice: "Selling Price",
      discountRate: "Discount %",
      taxRate: "Tax Rate %",
      subtotal: "Subtotal",
      discount: "Discount",
      tax: "Tax",
      lineTotal: "Line Total",
      cancel: "Cancel",
      updateItem: "Update Item",
      addItem: "Add Item",
    },
    invoiceViewDialog: {
      title: "Invoice Details",
      description: "Invoice #{number}",
      customerInformation: "Customer Information",
      name: "Name",
      email: "Email",
      salesOrder: "Sales Order",
      invoiceDetails: "Invoice Details",
      invoiceDate: "Invoice Date",
      dueDate: "Due Date",
      warehouse: "Warehouse",
      location: "Location",
      paymentTerms: "Payment Terms",
      defaultPaymentTerms: "Net 30",
      billingAddress: "Billing Address",
      lineItems: "Line Items",
      itemDescription: "Description",
      lineDetailsLoading: "Loading invoice line details...",
      lineDetailsLoadError: "Unable to load the invoice line details.",
      retry: "Retry",
      quantity: "Quantity",
      unit: "Unit",
      unitPrice: "Selling Price",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      subtotal: "Subtotal",
      totalAmount: "Total Amount",
      amountPaid: "Amount Paid",
      amountDue: "Amount Due",
      paymentHistory: "Payment History ({count})",
      date: "Date",
      paymentNumber: "Payment #",
      method: "Method",
      balanceRemaining: "Balance Remaining",
      reference: "Ref: {value}",
      termsConditions: "Terms & Conditions",
      notes: "Notes",
      generatingPdf: "Generating PDF...",
      downloadPdf: "Download PDF",
      preparingPrint: "Preparing Print...",
      printInvoice: "Print Invoice",
      notAvailable: "N/A",
      draft: "Draft",
      sent: "Sent",
      paidStatus: "Paid",
      partiallyPaid: "Partially Paid",
      overdue: "Overdue",
      cancelled: "Cancelled",
    },
    recordPaymentDialog: {
      invoiceIdRequired: "Invoice ID is required",
      amountRequired: "Amount must be greater than 0",
      paymentDateRequired: "Payment date is required",
      paymentMethodRequired: "Payment method is required",
      title: "Record Payment",
      description: "Record a payment for invoice {invoiceNumber}",
      totalAmount: "Total Amount",
      amountPaid: "Amount Paid",
      amountDue: "Amount Due",
      paymentAmount: "Payment Amount",
      paymentDate: "Payment Date",
      paymentMethod: "Payment Method",
      selectPaymentMethod: "Select payment method",
      bankTransfer: "Bank Transfer",
      check: "Check",
      cash: "Cash",
      creditCard: "Credit Card",
      wireTransfer: "Wire Transfer",
      other: "Other",
      referenceNumber: "Reference Number",
      referencePlaceholder: "Check number, transaction ID, etc.",
      notes: "Notes",
      notesPlaceholder: "Additional payment details...",
      cancel: "Cancel",
      recording: "Recording...",
      recordPayment: "Record Payment",
      recordSuccess: "Payment recorded successfully",
      recordError: "Failed to record payment",
    },
    posPage: {
      title: "Point of Sale",
      subtitle: "Quick checkout for walk-in customers",
      warehouseRequired: "Select a warehouse before adding items or completing the sale.",
      searchAndAddItems: "Search and add items...",
      searchItems: "Search items...",
      noItemsFound: "No items found.",
      outOfStock: "Out of Stock",
      lowStock: "Low Stock",
      stockLabel: "Stock: {count}",
      clear: "Clear",
      itemNumber: "#",
      item: "Item",
      unit: "Unit",
      pricingTier: "Selling Price",
      selectPricingTier: "Select selling price",
      price: "Selling Price",
      qty: "Qty",
      discount: "Discount",
      total: "Total",
      noItemsInCart: "No items in cart.",
      noItemsInCartDescription: "Search and add items to begin.",
      customer: "Customer",
      walkInCustomer: "Walk-in Customer",
      searchPlaceholder: "Search customers by code or name...",
      noCustomersFound: "No customers found",
      billSummary: "Bill Summary",
      items: "Items",
      subtotal: "Subtotal",
      vat: "VAT (12% incl.)",
      proceedToPayment: "Proceed to Payment",
      paymentMethod: "Payment Method",
      cash: "Cash",
      card: "Card",
      gcash: "GCash",
      maya: "Maya",
      amountReceived: "Amount Received",
      change: "Change",
      cancel: "Cancel",
      completeSale: "Complete Sale",
      transactionSuccess: "Transaction completed successfully",
      transactionError: "Failed to complete transaction",
      outOfStockError: "{name} is out of stock",
      outOfStockDescription: "Cannot add items with zero or negative stock",
      insufficientStockError: "Insufficient stock for {name}",
      insufficientStockDescription:
        "Only {available} units available. Currently in cart: {current}",
      checkoutStockError: "Cannot complete checkout - Insufficient stock",
    },
    posTransactionsPage: {
      title: "POS Transactions",
      subtitle: "View and manage point of sale transactions",
      totalTransactions: "Total Transactions",
      completed: "Completed",
      voided: "Voided",
      totalSales: "Total Sales",
      searchPlaceholder: "Search by transaction number, customer, or cashier (3+ chars)",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      allCashiers: "All Cashiers",
      clearFilters: "Clear Filters",
      transactionNumber: "Transaction #",
      dateTime: "Date & Time",
      customer: "Customer",
      cashier: "Cashier",
      items: "Items",
      amount: "Amount",
      status: "Status",
      actions: "Actions",
      loading: "Loading transactions...",
      emptyFiltered: "No transactions found matching your filters",
      empty: "No transactions yet",
      walkInCustomer: "Walk-in Customer",
      itemsCount: "{count} items",
      print: "Print",
      moreActions: "More actions",
      printReceipt: "Print Receipt",
      voidTransaction: "Void Transaction",
      adminPinTitle: "Administrator Verification Required",
      adminPinDescription: "Please enter administrator PIN to void this transaction.",
      cancel: "Cancel",
      voidTitle: "Void Transaction",
      voidDescription:
        "Are you sure you want to void transaction {transactionNumber}? This action cannot be undone.",
      voidAction: "Void Transaction",
      voidSuccess: "Transaction voided successfully",
      voidError: "Failed to void transaction",
      completedStatus: "Completed",
      voidedStatus: "Voided",
    },
    adminPinDialog: {
      defaultTitle: "Administrator Verification Required",
      defaultDescription: "Please enter administrator PIN to proceed with this action.",
      pinRequired: "Please enter PIN",
      invalidPin: "Invalid PIN. Please try again.",
      verifyFailed: "Verification failed. Please try again.",
      pinLabel: "Administrator PIN",
      pinPlaceholder: "Enter PIN",
      cancel: "Cancel",
      verifying: "Verifying...",
      verify: "Verify",
    },
    receiptPanel: {
      title: "Receipt",
      print: "Print",
      download: "Download",
      generating: "Generating receipt...",
      failed: "Failed to generate receipt",
      previewTitle: "Receipt Preview",
    },
    posTransactionDetailsDialog: {
      title: "Transaction Details",
      transactionInformation: "Transaction Information",
      customerInformation: "Customer Information",
      printReceipt: "Print Receipt",
      transactionNumber: "Transaction Number",
      dateTime: "Date & Time",
      cashier: "Cashier",
      customer: "Customer",
      walkInCustomer: "Walk-in Customer",
      status: "Status",
      items: "Items",
      item: "Item",
      quantity: "Quantity",
      unitPrice: "Unit Price",
      discount: "Discount",
      total: "Total",
      subtotal: "Subtotal",
      tax: "Tax ({rate}% incl.)",
      totalAmount: "Total Amount",
      payment: "Payment",
      amountPaid: "Amount Paid",
      change: "Change",
      notes: "Notes",
      completed: "Completed",
      voided: "Voided",
      notAvailable: "-",
      close: "Close",
    },
    itemsPage: {
      refreshing: "Refreshing items...",
      title: "Inventory Master",
      subtitle: "Manage items with real-time stock levels",
      export: "Export",
      exportCsv: "Export CSV",
      exportXlsx: "Export XLSX",
      exportPdf: "Export PDF",
      createItem: "Create Item",
      totalItems: "Total Items",
      totalItemsDescription: "In inventory",
      totalAvailableValue: "Total Available Value",
      totalAvailableValueDescription: "Current sellable stock",
      lowStock: "Low Stock",
      lowStockDescription: "Needs reorder",
      outOfStock: "Out of Stock",
      outOfStockDescription: "No available inventory",
      searchPlaceholder: "Search by item, supplier code, or name...",
      categoryPlaceholder: "Category",
      allCategories: "All Categories",
      image: "Image",
      itemCode: "Item Code",
      supplierCode: "Supplier Code",
      itemName: "Item Name",
      category: "Category",
      uom: "UOM",
      onHand: "On Hand",
      allocated: "Allocated",
      putawayQty: "Putaway Qty",
      inTransitCompany: "In Transit",
      openInTransit: "View in-transit shipments for {item} ({quantity})",
      inTransitScope:
        "Includes supplier load lists marked In Transit across all business units, regardless of the warehouse filter. Quantities leave this total when the load list is marked Arrived.",
      buInventory: "All Inventories",
      available: "Available",
      normal: "Normal",
      overstock: "Overstock",
      inactive: "Inactive",
      unknown: "Unknown",
      purchasePrice: "Purchase Price",
      listPrice: "List Price",
      errorLoadingTitle: "Error Loading Items",
      unauthorizedMessage: "Please log in to view inventory items.",
      loadErrorMessage: "Unable to load inventory data. Please try again.",
      retry: "Retry",
      empty: "No items found. Create your first item to get started.",
      filteredEmpty: "No items match the current filters.",
      activateTitle: "Activate Item",
      activateDescription: 'Activate "{name}"? Its stock and transaction history are kept.',
      activateSuccess: "Item activated successfully",
      deactivateTitle: "Deactivate Item",
      deactivateDescription:
        'Deactivate "{name}"? Its stock and transaction history are kept, and you can activate it again from Inventory Master.',
      deactivateSuccess: "Item deactivated successfully",
      savingActivation: "Updating status…",
      activationInvalidRequest:
        "Could not apply this status change. Reload the page and try again.",
      activationUnauthorized: "Sign in again before changing the item status.",
      activationForbidden: "Ask an administrator for permission to edit inventory items.",
      activationNotFound:
        "This item is no longer available. Reload the item list before trying again.",
      activationFailed: "Could not update the item status. Try again.",
      noDataToExport: "No data to export",
      exportSuccess: "Inventory exported successfully",
      exporting: "Exporting...",
      exportError: "Failed to export inventory",
      exportTooLarge: "Export is too large. Narrow the filters and try again.",
      editAriaLabel: "Edit",
      moreActions: "More",
      filters: "Filters",
      warehouse: "Warehouse",
      clearAllFilters: "Clear All",
    },
    itemQuantityComposition: {
      openOnHand: "View on-hand breakdown for {item}: {quantity}",
      openAvailable: "View available breakdown for {item}: {quantity}",
      onHandTitle: "On Hand Breakdown",
      availableTitle: "Available Breakdown",
      totalOnHand: "Total On Hand",
      totalAvailable: "Total Available",
      reconciliation: "{onHand} On Hand − {reserved} Reserved = {available} Available",
      reconciliationWithPutaway:
        "{onHand} On Hand − {reserved} Reserved − {putaway} Pending Putaway = {available} Available",
      locationOrBatch: "Location / Batch",
      warehouseTotal: "Total",
      locationSubtotal: "Subtotal",
      qty: "Qty",
      qtyWithUnit: "Qty ({unit})",
      receivedDate: "Received",
      expirationDate: "Expires",
      unassignedLocation: "Unassigned Location",
      unnamedLocation: "Unnamed Location",
      pendingPutaway: "Pending Putaway",
      pendingPutawayHint: "Received, not shelved yet.",
      warehouseReservation: "Warehouse Reservation Adjustment",
      warehouseReservationHint: "Reserved at warehouse level, not yet allocated to a batch.",
      reservedOnRow: "{quantity} Reserved",
      expired: "Expired",
      expiresToday: "Expires Today",
      expiresInDays: "{count, plural, one {In # Day} other {In # Days}}",
      receivedOn: "Received {date}",
      expiresOn: "Expires {date}",
      subtotalsNote: "Subtotals include rows on other pages.",
      noBatch: "No Batch",
      empty: "No stock to show for this quantity.",
      loadError: "Unable to load the quantity breakdown. Please try again.",
      balanceMismatch:
        "The warehouse and batch balances do not match. Try again, and if the issue continues, ask your inventory administrator to reconcile the balances for this item.",
    },
    stockInTransitPage: {
      title: "Stock In Transit",
      subtitle: "Incoming supplier shipments across all business units.",
      summaryLabel: "Stock In Transit Summary",
      itemCount: "{count, plural, one {# Item} other {# Items}}",
      loadListCount: "{count, plural, one {# Load List} other {# Load Lists}}",
      lateLoadListCount: "{count} Late",
      itemListLabel: "Items In Transit",
      itemSearchLabel: "Search by item, load list, supplier, or destination",
      itemSearchPlaceholder: "Search item, load list, supplier…",
      loadMore: "Load More",
      loadingMore: "Loading…",
      selectedItemDetails: "Selected Item Shipments",
      inTransitOnLoadLists:
        "{quantity} in transit on {count, plural, one {# load list} other {# load lists}}",
      inTransitLoadListCount:
        "In transit on {count, plural, one {# load list} other {# load lists}}",
      baseUnits: "Base units",
      quantityWithUnit: "{quantity} {unit}",
      unitWithConversion: "{unit} ({quantityPerUnit})",
      baseQuantityInParentheses: "({quantity})",
      arrivalMix: "Arrival Mix",
      late: "Late",
      next7Days: "Next 7 Days",
      days8To14: "8–14 Days",
      later: "Later",
      noEta: "No ETA",
      arrivalTimeline: "Arrival Timeline",
      notScheduled: "Not Scheduled",
      daysLate: "{count, plural, one {# Day Late} other {# Days Late}}",
      today: "Today",
      inDays: "{count, plural, one {In # Day} other {In # Days}}",
      nextArrival: "{date} · {relative}",
      containerCount: "{count, plural, one {# Container} other {# Containers}}",
      shipmentCount: "{count, plural, one {# Shipment} other {# Shipments}}",
      sameDateShipments: "{count, plural, one {# shipment} other {# shipments}} arriving {date}",
      destinationQuantity: "{destination} {quantity}",
      supplierToDestination: "{supplier} to {destination}",
      shipmentDetails: "{container} · {liner}",
      noContainer: "No Container",
      noLiner: "No Liner",
      notAvailable: "--",
      emptyTitle: "No stock is currently in transit",
      emptyDescription: "Load lists appear here when marked In Transit.",
      noMatchingItems: "No matching items in transit",
      tryAnotherItemSearch: "Try a different item, load list, supplier, or destination.",
      loadErrorTitle: "Unable to load stock in transit",
      retry: "Retry",
    },
    itemLedger: {
      title: "Stock Ledger",
      description: "Item movement history with a running balance for one warehouse.",
      filters: "Filters",
      item: "Item",
      warehouse: "Warehouse",
      startDate: "Start Date",
      endDate: "End Date",
      movementType: "Movement Type",
      allMovements: "All Movements",
      stockIn: "Stock In",
      stockOut: "Stock Out",
      stockInShort: "IN",
      stockOutShort: "OUT",
      transfer: "Transfer",
      adjustment: "Adjustment",
      openingBalance: "Opening Balance",
      totalIn: "Total IN",
      totalOut: "Total OUT",
      closingBalance: "Closing Balance",
      stockReceived: "Stock received",
      stockIssued: "Stock issued",
      currentStock: "Current stock",
      selectWarehouseTitle: "Select a warehouse to view this ledger.",
      selectWarehouseDescription:
        "Running balances are calculated separately for each inventory location.",
      date: "Date",
      dateAndTime: "Date & Time",
      voucher: "Voucher",
      type: "Type",
      transactionQuantity: "Transaction Qty",
      stockEffect: "Stock Effect",
      internalTransfer: "Internal transfer",
      balance: "Balance",
      rate: "Rate",
      value: "Value",
      loadError: "Unable to load the stock ledger. Please try again.",
      emptyTitle: "No transactions found.",
      emptyDescription: "No stock movements match the selected filters.",
      selectFiltersTitle: "Select an item and warehouse to view the ledger.",
      selectFiltersDescription: "Choose the filters above to view detailed stock movement history.",
    },
    inventoryReservationsPage: {
      title: "Inventory Reservations",
      description:
        "Audit warehouse commitments and the physical batch and location allocations that fulfill them.",
      searchLabel: "Search source reference or item",
      searchPlaceholder: "Search source reference or item...",
      warehouseFilter: "Warehouse",
      allWarehouses: "All warehouses",
      sourceTypeFilter: "Source type",
      allSourceTypes: "All source types",
      sourceDeliveryNote: "Delivery Note",
      sourceSalesOrder: "Sales Order",
      sourceTransformation: "Transformation",
      sourceFrameJobOrder: "Frame Job Order",
      statusFilter: "Status",
      allStatuses: "All statuses",
      sortBy: "Sort by",
      sortOrder: "Sort order",
      descending: "Descending",
      ascending: "Ascending",
      source: "Source",
      item: "Item",
      warehouse: "Warehouse",
      committed: "Committed",
      physicallyAllocated: "Allocated",
      consumed: "Consumed",
      released: "Released",
      statusLabel: "Status",
      updated: "Updated",
      allocationDetails: "Physical allocation details",
      showAllocations: "Show physical allocations",
      hideAllocations: "Hide physical allocations",
      allocationOwner: "Allocation owner",
      allocationOwnerPickList: "Pick List",
      allocationOwnerTransformation: "Transformation",
      batch: "Batch",
      location: "Location",
      allocated: "Allocated",
      allocationsLoadError: "Unable to load physical allocations.",
      retry: "Retry",
      noAllocations: "No physical batch or location allocations have been recorded yet.",
      loadErrorTitle: "Unable to load inventory reservations",
      loadErrorDescription: "The reservation ledger could not be loaded. Please try again.",
      emptyTitle: "No inventory reservations found",
      emptyDescription: "No warehouse commitments match the selected filters.",
      refreshing: "Refreshing reservations...",
      status: {
        active: "Active",
        partial: "Partially fulfilled",
        consumed: "Consumed",
        released: "Released",
        transferred: "Transferred",
        closed: "Closed",
      },
    },
    inventoryItemPage: {
      rawMaterial: "Raw Material",
      finishedGood: "Finished Good",
      asset: "Asset",
      service: "Service",
      loadingTitle: "Loading Item...",
      loadingDescription: "Please wait while we load the item details...",
      errorLoadingTitle: "Error Loading Item",
      itemNotFound: "Item not found",
      itemDetails: "Item Details",
      editItem: "Edit Item",
      addItemDetails: "Add Item Details",
      createNewItem: "Create New Item",
      itemDetailsDescription: "Review item information, pricing tiers, and stock locations.",
      editItemDescription: "Update item information and manage pricing tiers across tabs.",
      addItemDetailsDescription:
        "Item created successfully! Continue to the Prices and Locations tabs to complete setup.",
      createNewItemDescription:
        "Create a new item by filling in the basic information. You will be able to add pricing and locations after saving.",
      createPageDescription: "Add a new item to your inventory",
      updatePageDescription: "Update item information",
      generalTab: "General",
      overviewTab: "Overview",
      pricesTab: "Prices",
      unitOptionsTab: "Unit Options",
      ledgerTab: "Ledger",
      locationsTab: "Locations",
      basicInformation: "Basic Information",
      itemCodeLabel: "Item Code *",
      supplierCodeLabel: "Supplier Code",
      sopLabel: "SOP",
      itemTypeLabel: "Item Type *",
      selectItemType: "Select item type",
      itemNameLabel: "Item Name *",
      chineseNameLabel: "Chinese Name",
      descriptionLabel: "Description",
      dimensionsSectionTitle: "Dimensions",
      dimensionsSectionDescription: "Stored item dimensions used by downstream calculations",
      lengthLabel: "Length",
      widthLabel: "Width",
      heightLabel: "Height",
      dimensionUnitLabel: "Dimension Unit",
      dimensionPlaceholder: "0.00",
      dimensionUnitPlaceholder: "mm",
      itemImageLabel: "Item Image",
      classificationAndUnit: "Classification & Unit of Measure",
      categoryLabel: "Category *",
      selectCategory: "Select category",
      unitOfMeasureLabel: "Unit of Measure *",
      selectUom: "Select UOM",
      pricingInformation: "Pricing Information",
      purchasePriceLabel: "Purchase Price",
      importCostLabel: "Import Cost",
      importCurrencyLabel: "Import Currency",
      importCostDescription: "Optional purchasing cost in the supplier/import currency.",
      selectImportCurrency: "Select currency",
      listPriceLabel: "Selling Price *",
      availableQtyLabel: "Available Qty",
      reservedQtyLabel: "Reserved Qty",
      onHandLabel: "On Hand",
      inventoryManagement: "Inventory Management",
      reorderLevelLabel: "Reorder Level",
      reorderLevelDescription: "Alert when stock falls below this level",
      reorderQtyLabel: "Reorder Quantity",
      reorderQtyDescription: "Suggested quantity to reorder",
      maxStockLevelLabel: "Max Stock Level",
      customFieldsTitle: "Custom Fields",
      customFieldsDescription: "Additional item metadata imported or stored with this item",
      noCustomFields: "No custom fields stored for this item.",
      customFieldTrue: "True",
      customFieldFalse: "False",
      customFieldKeyLabel: "Key",
      customFieldValueLabel: "Value",
      customFieldKeyPlaceholder: "Field name",
      customFieldValuePlaceholder: "Field value",
      addCustomField: "Add Field",
      deleteCustomField: "Delete custom field",
      moreCustomFieldActions: "More custom field actions",
      moreUnitOptionActions: "More unit option actions",
      addCustomFieldTitle: "Add Custom Field",
      editCustomFieldTitle: "Edit Custom Field",
      customFieldDialogDescription: "Save a single custom field for this item.",
      saveCustomField: "Save Field",
      customFieldKeyRequired: "Enter a key for each custom field.",
      customFieldDuplicateKey: "Custom field keys must be unique.",
      customFieldsUpdated: "Custom fields updated.",
      customFieldsUpdateError: "Failed to update custom fields.",
      customFieldDeleted: "Custom field deleted.",
      customFieldDeleteError: "Failed to delete custom field.",
      itemInformationTitle: "Item Information",
      itemInformationDescription: "Basic details about this item",
      itemInformationCreateDescription: "Fill in the details below to create a new item.",
      itemInformationEditDescription: "Update the item details below.",
      itemCodeImmutableDescription: "Item code cannot be changed",
      activeStatusLabel: "Active Status",
      activeStatusDescription: "Set whether this item is active and available for use",
      editItemAction: "Edit Item",
      backToItems: "Back to Items",
      noCategory: "No category",
      uncategorized: "Uncategorized",
      perUnitPrefix: "Per",
      marginLabel: "Margin",
      reorderQtyShortLabel: "Reorder Qty",
      baseUomLabel: "Base UOM",
      noImage: "No image",
      barcodeLabel: "Barcode",
      barcodeImageAlt: "Barcode {barcode}",
      primaryBarcodeDescription: "Base unit barcode generated for this item.",
      barcodeGeneratedDescription:
        "The base-unit barcode is generated automatically and cannot be edited here.",
      noBarcode: "No barcode",
      unitOptionsTitle: "Unit Options",
      unitOptionsDescription: "Item-specific units, quantities, and barcodes.",
      addUnitOption: "Add Unit Option",
      editUnitOption: "Edit Unit Option",
      unitOptionDialogDescription:
        "Configure item-specific quantity and default behavior for this unit option.",
      noUnitOptions: "No unit options available.",
      noUnitOptionsDescription: "Add your first unit option to get started.",
      unitLabel: "Unit",
      qtyPerUnitLabel: "Qty per Unit",
      statusLabel: "Status",
      actionsLabel: "Actions",
      displayLabelLabel: "Display Label",
      displayLabelPlaceholder: "Optional label override",
      defaultLabel: "Default",
      activeLabel: "Active",
      inactiveLabel: "Inactive",
      baseLabel: "Base",
      setDefaultAction: "Set Default",
      showInInventoryAction: "Show in Inventory",
      removeFromInventoryPreviewAction: "Remove from Inventory Preview",
      inventoryPreviewLabel: "Inventory Preview",
      inventoryPreviewEnabled: "Inventory preview unit updated.",
      inventoryPreviewDisabled: "Inventory preview unit removed.",
      inventoryPreviewSaveError: "Could not save the inventory preview unit. Try again.",
      inventoryPreviewInvalidRequestError:
        "Refresh Unit Options and select the unit again, then retry.",
      inventoryPreviewForbiddenError:
        "You do not have permission to change the inventory preview unit. Ask an administrator for item edit access.",
      inventoryPreviewNotFoundError:
        "This unit option is no longer available. Refresh Unit Options and choose another unit.",
      inventoryPreviewIneligibleError:
        "Choose an active unit option other than the base unit, then retry.",
      deactivateAction: "Deactivate",
      activateAction: "Activate",
      deleteAction: "Delete",
      saveUnitOption: "Save Unit Option",
      defaultUnitOptionDescription: "Use this unit option by default in item-specific flows.",
      activeUnitOptionDescription: "Inactive options remain hidden from future selection.",
      unitOptionValidationError: "Select a unit and enter a positive quantity.",
      unitOptionDuplicateError: "A unit option with this unit and quantity already exists.",
      unitOptionAdded: "Unit option added.",
      unitOptionUpdated: "Unit option updated.",
      unitOptionDeleted: "Unit option deleted.",
      unitOptionActivated: "Unit option activated.",
      unitOptionDeactivated: "Unit option deactivated.",
      unitOptionDefaultUpdated: "Default unit option updated.",
      unitOptionSaveError: "Failed to save unit option.",
      unitOptionDeleteError: "Failed to delete unit option.",
      qrCodeLabel: "QR Code",
      noQrCode: "No QR code",
      pricingDetailsTitle: "Pricing Details",
      pricingDetailsDescription: "Cost and pricing information",
      profitMarginLabel: "Profit Margin",
      reorderSettingsDescription: "Reorder settings and thresholds",
      inTransitLabel: "In Transit",
      itemImageDescription: "Upload or update the item image",
      qrCodeReadonlyDescription:
        "SKU QR code is generated automatically and cannot be edited here.",
      noQrCodeAvailable: "No QR code available",
      workflowInfo:
        "Fill in the basic item information below. After saving, you will be able to add pricing tiers and location details.",
      close: "Close",
      cancel: "Cancel",
      edit: "Edit",
      saving: "Saving...",
      updateItem: "Update Item",
      saveAndContinue: "Save & Continue",
      itemCodePlaceholder: "ITEM-001",
      supplierCodePlaceholder: "Supplier item code",
      itemNamePlaceholder: "Enter item name",
      chineseNamePlaceholder: "Optional Chinese name",
      descriptionPlaceholder: "Enter description",
      purchasePricePlaceholder: "0.00",
      importCostPlaceholder: "0.00",
      sopPlaceholder: "0.00",
      sopDescription: "Optional item-level SOP value reserved for future use.",
      sopReadonlyDescription: "You can view SOP but do not have permission to edit it.",
      listPricePlaceholder: "0.00",
      reorderLevelPlaceholder: "0",
      reorderQtyPlaceholder: "0",
      updateSuccess: "Item updated successfully",
      missingCompany: "User company information not available",
      createSuccess: "Item created successfully!",
      createSuccessDescription: "You can now add pricing and locations",
      updateError: "Failed to update item",
      createError: "Failed to create item",
    },
    itemValidation: {
      codeRequired: "Item code is required",
      codeMax: "Item code must be less than 50 characters",
      codeFormat: "Item code must contain only uppercase letters, numbers, spaces, and hyphens",
      nameRequired: "Item name is required",
      nameMax: "Item name must be less than 200 characters",
      chineseNameMax: "Chinese name must be less than 200 characters",
      supplierCodeMax: "Supplier code must be less than 100 characters",
      sopMin: "SOP must be 0 or greater",
      descriptionMax: "Description must be less than 1000 characters",
      uomRequired: "Unit of measure is required",
      categoryRequired: "Category is required",
      purchasePriceMin: "Purchase price must be 0 or greater",
      importCostMin: "Import cost must be 0 or greater",
      importCurrencyRequired: "Import currency is required when import cost is provided",
      listPriceMin: "List price must be 0 or greater",
      dimensionMin: "Dimension must be 0 or greater",
      reorderLevelMin: "Reorder level must be 0 or greater",
      reorderQtyMin: "Reorder quantity must be 0 or greater",
    },
    itemLocationsTab: {
      searchLocations: "Search location addresses",
      locationMapOffFloorCount:
        "{count} stock locations are outside this floor or have no mapped rack ancestor.",

      title: "Locations",
      description:
        "Stock by warehouse location. Each warehouse has one preferred storage location for this item.",
      moveStock: "Move Stock",
      locationMap: "Location Map",
      locationMapTitle: "Item Location Map",
      locationMapDescription:
        "Select a warehouse to see every mapped rack currently holding this item.",
      locationMapItem: "Item",
      locationMapWarehouse: "Warehouse",
      locationMapLoading: "Loading location map",
      locationMapLoadError: "Unable to load the location map",
      locationMapLoadErrorDescription:
        "Check your access or connection, then try loading the map again.",
      locationMapRetry: "Try Again",
      locationMapNotConfigured: "No floor map configured",
      locationMapNotConfiguredDescription:
        "Configure a floor map for this warehouse before viewing item locations.",
      locationMapNoMappedLocations:
        "These racks are not shown on this floor. Select another floor or configure their mappings: {locations}",
      locationMapItemRack: "Rack holding this item",
      locationMapImageError: "The floor-plan image could not be displayed.",
      loadError: "Failed to load item locations.",
      empty: "No location stock found.",
      warehouse: "Warehouse",
      onHand: "On Hand",
      reserved: "Reserved",
      available: "Available",
      maxStock: "Max Stock",
      inTransit: "In Transit",
      estArrival: "Est Arrival",
      editMaxStock: "Set Max",
      printBatchQr: "Print QR",
      printingBatchQr: "Printing...",
      printBatchQrSuccess: "{count} batch QR labels opened for printing",
      printBatchQrError: "Failed to print batch QR label",
      batchLabelReference: "ITEM BATCH",
      batchPrintDialogTitle: "Print Batch QR Labels",
      batchPrintDialogDescription:
        "Print labels for batch {batch}, with {quantity} currently on hand.",
      batchLabelCount: "Number of labels",
      batchLabelCountHelp: "Enter a whole number from 1 to {max}.",
      invalidBatchLabelCount: "Enter a whole-number label count from 1 to {max}.",
      printBatchLabels: "Print Labels",
      batchPrintUnit: "Unit",
      selectBatchPrintUnit: "Select a unit",
      batchPrintUnitHelp:
        "Each label's Qty uses the selected unit's Qty / Unit. Current on-hand is not divided.",
      preferredRackUpdated: "Preferred location updated",
      preferredLocationUnavailable:
        "This location cannot store stock. Choose an active storage location as the preferred location.",
      updatePreferredRackError: "Failed to update preferred location",
      maxStockUpdated: "Max stock level updated",
      maxStockError: "Failed to update max stock level",
      selectWarehouseForMaxStock: "Select a warehouse to update max stock.",
      enterValidMaxStock: "Enter a valid max stock level.",
      selectDifferentLocations: "Select two different locations.",
      enterValidQuantity:
        "Enter a positive quantity up to 1,000,000,000 with at most two decimal places.",
      stockMoved: "Stock moved successfully",
      moveStockError: "Failed to move stock",
      batchCode: "Batch Code",
      receivedDate: "Received Date",
      expirationDate: "Expiration Date",
      editExpiration: "Edit Expiration",
      moreBatchActions: "More batch actions",
      clearExpiration: "Clear Date",
      expirationBatchDescription:
        "Batch {batch}. Changes apply to all locations holding this batch.",
      expirationInvalid: "Enter a valid expiration date or clear it.",
      expirationNotFound:
        "This batch is no longer available. Close this dialog and refresh the list.",
      expirationForbidden:
        "You cannot edit batch expiration dates. Ask an administrator for access.",
      expirationSaveFailed: "Could not save the expiration date. Try again.",

      moveDialogTitle: "Move Stock",
      moveDialogDescription:
        "Move stock between storage locations or warehouses in the same business unit.",
      sourceWarehouseLabel: "Source Warehouse",
      destinationWarehouseLabel: "Destination Warehouse",
      moveUnitLabel: "Unit",
      moveBatchLabel: "Batches",
      moveAllBatchesHelp:
        "Every batch at the source location is selected, except the ones you uncheck. Stock leaves the oldest selected batches first.",
      moveSelectedBatchesHelp:
        "Only the checked batches will move. Stock leaves the oldest checked batch first.",
      moveBatchSelectAll: "Select All",
      moveBatchSelectionRequired: "Check at least one batch to move.",
      moveBatchLimitExceeded:
        "Select at most {limit} individual batches. Use Select All to move every batch instead.",
      moveBatchNoneSelected: "No batches selected.",
      moveBatchCountSelected: "{count} selected across all pages.",
      moveBatchAllSelected: "All batches selected, including batches on other pages.",
      moveBatchAllExceptSelected: "All batches selected except {count} unchecked.",
      moveBatchPageContext: "Page {page}, up to {size} batches per page.",
      moveBatchAvailable: "Available: {quantity} {unit}",
      moveSelectedBatchesAvailable: "Available in {count} selected batches: {quantity} {unit}",
      moveBatchesLoading: "Loading batches...",
      moveBatchesEmpty: "No batches with available stock at this location.",
      moveBatchesError: "Could not load batches.",
      moveBatchesRetry: "Retry",
      moveBatchInsufficientStock:
        "The selected batches no longer hold enough available stock, even if the source location does. Reduce the quantity, check more batches, or choose Select All to move across every batch.",
      moveBatchUnavailable:
        "A selected batch is no longer available at the source location. Remove unavailable batches or choose another source.",
      moveRemoveUnavailableBatches: "Remove unavailable batches",
      moveFullAvailabilityNotMovable:
        "The full selected quantity of {quantity} {unit} cannot be moved in one transfer because quantities are limited to two decimal places and 1,000,000,000. Enter a smaller quantity.",
      moveSourceAvailable: "Available at source: {quantity} {unit}",
      moveAvailabilityUnavailable:
        "Source stock is unavailable. Retry to check the available balance.",
      moveAvailabilityLoading: "Checking available stock...",
      moveTotalQuantity: "Total quantity: {quantity} {unit}",
      moveQuantityInvalid:
        "Enter a positive quantity with at most two decimal places. The converted base quantity must also have at most two decimal places and cannot exceed 1,000,000,000.",
      moveStockQuantityInvalid: "Enter a positive quantity with at most two decimal places.",
      moveQuantityHelp:
        "The amount defaults to everything the selected batches hold. Change it to move less. Stock moves in base units ({unit}), oldest selected batch first.",
      moveUnauthorized: "Sign in again before moving stock.",
      moveForbidden:
        "You do not have permission to move stock in this business unit. Ask an administrator for access.",
      moveContextInvalid: "Select a valid business unit before moving stock.",
      moveDetailsInvalid:
        "Select different source and destination locations and enter a positive quantity with up to two decimal places.",
      moveWarehouseInvalid:
        "Select active source and destination warehouses in the current business unit.",
      moveLocationInvalid: "Select active storage locations in the chosen warehouses.",
      moveItemUnavailable: "This item is no longer available. Refresh the item and try again.",
      moveInsufficientStock:
        "The source location no longer has enough available stock. Refresh stock levels, reduce the quantity, or select another source.",
      moveDestinationUnavailable:
        "The destination stock record is inactive or deleted. Restore it or select another destination.",
      moveBatchConflict:
        "The destination has the same batch code with a different receipt or expiration date (including an unset expiration date), or a deleted batch. Review the batch dates and correct any inaccurate records, or select another warehouse.",
      selectWarehouse: "Select warehouse",
      fromLocationLabel: "From Location",
      toLocationLabel: "To Location",
      quantityLabel: "Quantity",
      quantityPlaceholder: "Enter quantity to move",
      maxStockDialogTitle: "Set Max Stock",
      maxStockDialogDescription: "Set the maximum stock threshold for {warehouse}.",
      maxStockDialogDescriptionFallback: "Set the maximum stock threshold for this warehouse.",
      maxStockPlaceholder: "Leave blank to disable",
      maxStockHelp:
        "Items are marked as overstock when available stock exceeds this warehouse threshold.",
      saveMaxStock: "Save Max Stock",
      unnamed: "Unnamed",
      cancel: "Cancel",
      saving: "Saving...",
      moving: "Moving...",
      preferredBadge: "Preferred",
      whereStored: "Where It's Stored",
      stockTreeLabel: "Stock by location in {warehouse}",
      onLocationItself: "On {location} itself",
      treeLoadError: "Could not load these locations.",
      showMoreLocations: "Show {count} more",
      includingSublocations: "Including Sublocations",
      storedHere: "Stored Here",
      setAsPreferred: "Set as Preferred",
      moveFromHere: "Move Stock From Here",
      insideLocation: "Inside {location}",
      moreInTree: "{count} more in the tree",
      storedDirectlyOn: "Stored directly on {location}",
      batchesIn: "Batches in {location}",
      selectLocationHint: "Select a location to see its batches and actions.",
      locationsHoldingItem:
        "{count, plural, one {# location holds} other {# locations hold}} this item",
      preferredLocation: "Preferred Location",
      preferredNotSet: "Not set",
      changePreferredLocation: "Change",
      preferredDialogTitle: "Preferred Location",
      preferredDialogDescription: "Choose where new stock of this item is put away in {warehouse}.",
      savePreferred: "Save",
    },
    itemPricesTab: {
      title: "Item Prices",
      description: "Manage multi-tier pricing for this item (e.g., Factory Cost, Wholesale, SRP)",
      addPrice: "Add Price",
      deleteSuccess: "Price deleted successfully",
      deleteError: "Failed to delete price",
      morePriceActions: "More price actions",
      empty: "No prices found for this item.",
      emptyDescription: "Add your first price tier to get started.",
      priceTier: "Price Tier",
      tierName: "Tier Name",
      price: "Price",
      effectiveFrom: "Effective From",
      effectiveTo: "Effective To",
      status: "Status",
      active: "Active",
      inactive: "Inactive",
      actions: "Actions",
      deleteTitle: "Delete Price",
      deleteDescription: "Are you sure you want to delete this price?",
      deleteDescriptionWithName:
        'Are you sure you want to delete the price ₱{price} for "{name}"? This action cannot be undone.',
    },
    priceFormDialog: {
      editTitle: "Edit Price",
      createTitle: "Create Price",
      editDescription: "Update price tier information",
      createDescription: "Add a new price tier for this item",
      priceTierCodeLabel: "Price Tier Code",
      priceTierCodeRequired: "Price tier code is required",
      priceTierCodePlaceholder: "e.g., fc, ws, srp",
      commonTiers: "Common tiers",
      priceTierNameLabel: "Price Tier Name",
      priceTierNameRequired: "Price tier name is required",
      priceTierNamePlaceholder: "e.g., Factory Cost, Wholesale",
      priceLabel: "Price",
      priceRequired: "Price is required",
      priceMin: "Price must be 0 or greater",
      pricePlaceholder: "0.0000",
      currencyCodeLabel: "Currency Code",
      currencyCodePlaceholder: "PHP",
      currencyCodeDescription: "Default: PHP (Philippine Peso)",
      effectiveFromLabel: "Effective From",
      effectiveFromRequired: "Effective from date is required",
      effectiveToLabel: "Effective To (Optional)",
      effectiveToDescription: "Leave empty for no expiry",
      activeLabel: "Active",
      cancel: "Cancel",
      updateAction: "Update Price",
      createAction: "Create Price",
      createSuccess: "Price created successfully",
      createError: "Failed to create price",
      updateSuccess: "Price updated successfully",
      updateError: "Failed to update price",
      noPriceSelected: "No price selected",
    },
    stockTransactionsPage: {
      title: "Stock Transactions",
      subtitle: "Track all inventory movements and adjustments",
      newTransaction: "New Transaction",
      searchPlaceholder: "Search item code, name, or reference",
      startDate: "Transaction date from",
      endDate: "Transaction date to",
      clearDates: "Clear dates",
      invalidDateRange:
        "Enter dates with a four-digit year. The end date must be on or after the start date.",
      typePlaceholder: "Type",
      allTypes: "All Types",
      stockIn: "Stock In",
      stockOut: "Stock Out",
      transfer: "Transfer",
      adjustment: "Adjustment",
      createdAt: "Created At",
      type: "Type",
      item: "Item",
      warehouse: "Warehouse",
      location: "Location",
      quantity: "Quantity",
      reference: "Reference",
      reason: "Reason",
      createdBy: "Created By",
      loadingError: "Error loading stock transactions. Please try again.",
      emptyTitle: "No stock transactions found",
      emptyDescription: "Try adjusting your search or filters.",
      badgeIn: "IN",
      badgeOut: "OUT",
      badgeTransfer: "TRANSFER",
      badgeAdjustment: "ADJUSTMENT",
    },
    stockTransactionDetail: {
      titleDescription: "Stock Transaction Details",
      transactionInformation: "Transaction Information",
      transactionCode: "Transaction Code",
      type: "Type",
      status: "Status",
      transactionDate: "Transaction Date",
      reference: "Reference",
      notes: "Notes",
      locationInformation: "Location Information",
      sourceLocation: "Source Location",
      destinationLocation: "Destination Location",
      location: "Location",
      locationUnavailable: "Location unavailable",
      createdBy: "Created By",
      createdAt: "Created At",
      transactionItems: "Transaction Items",
      itemCode: "Item Code",
      itemName: "Item Name",
      qtyBefore: "Qty Before",
      quantity: "Quantity",
      qtyAfter: "Qty After",
      unitCost: "Unit Cost",
      totalCost: "Total Cost",
      stockValueChanges: "Stock Value Changes",
      item: "Item",
      valuationRate: "Valuation Rate",
      valueBefore: "Value Before",
      valueAfter: "Value After",
      change: "Change",
      totalCostLabel: "Total Cost",
      stockIn: "Stock In",
      stockOut: "Stock Out",
      transfer: "Transfer",
      adjustment: "Adjustment",
      statusPosted: "Posted",
      statusDraft: "Draft",
      statusCompleted: "Completed",
      statusCancelled: "Cancelled",
      loadError: "Failed to load stock transaction",
    },
    stockAdjustmentsPage: {
      title: "Stock Adjustments",
      subtitle: "Manage stock corrections and adjustments",
      createAdjustment: "Create Adjustment",
      searchPlaceholder: "Search adjustments...",
      statusPlaceholder: "Status",
      typePlaceholder: "Type",
      allStatus: "All Status",
      allTypes: "All Types",
      draft: "Draft",
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
      posted: "Posted",
      physicalCount: "Physical Count",
      damage: "Damage",
      loss: "Loss",
      found: "Found",
      qualityIssue: "Quality Issue",
      other: "Other",
      adjustmentNumber: "Adjustment #",
      type: "Type",
      date: "Date",
      warehouse: "Warehouse",
      location: "Location",
      reason: "Reason",
      totalValue: "Total Value",
      status: "Status",
      actions: "Actions",
      loadingError: "Error loading stock adjustments. Please try again.",
      emptyTitle: "No stock adjustments found",
      emptyDescription: "Create your first adjustment to get started.",
      itemsCount: "{count, plural, one {# item} other {# items}}",
      post: "Post",
      deleteTitle: "Delete Stock Adjustment",
      deleteDescription:
        "Are you sure you want to delete adjustment {code}? This action cannot be undone.",
      deleting: "Deleting...",
      postTitle: "Post Stock Adjustment",
      postDescription: "Are you sure you want to post adjustment {code}?",
      postStepCreateTransaction: "Create a stock transaction",
      postStepUpdateStock: "Update stock levels in the warehouse",
      postStepUpdateLedger: "Update the stock ledger",
      summaryLabel: "This will",
      postActionWarning: "This action cannot be undone.",
      postSuccess: "Stock adjustment posted successfully.",
      posting: "Posting...",
      postAction: "Post Adjustment",
      detailsTitle: "Stock Adjustment Details",
      detailsDescription: "View adjustment {code}",
      detailsLoadError: "Could not load this stock adjustment’s details.",
      retryLoadingDetails: "Retry loading details",
      stockTransaction: "Stock Transaction",
      noLocation: "--",
      detailsNoLocation: "No location",
      detailsNoNotes: "No notes",
      stockTransactionPending: "Created when posted",
      editAdjustment: "Edit Adjustment",
    },
    stockAdjustmentForm: {
      editTitle: "Edit Stock Adjustment",
      createTitle: "Create Stock Adjustment",
      editDescription: "Edit adjustment {code}",
      createDescription: "Set where and why stock is changing, then add a line for each batch.",
      generalInformation: "General Information",
      adjustmentTypeLabel: "Adjustment Type",
      selectType: "Select type",
      adjustmentDateLabel: "Adjustment Date",
      warehouseLabel: "Warehouse",
      selectWarehouse: "Select warehouse",
      warehouseUnavailable: "No active warehouse assigned to this business unit",
      locationLabel: "Location",
      selectLocation: "Select location",
      selectWarehouseFirst: "Select warehouse first",
      reasonLabel: "Reason",
      reasonPlaceholder: "Enter reason for adjustment",
      notesLabel: "Notes (Optional)",
      notesPlaceholder: "Additional notes...",
      lineItemsTitle: "Line Items",
      addItem: "Add Item",
      selectWarehouseBeforeItems:
        "Select a warehouse above, then add a line for each batch you are adjusting.",
      warehouseUnavailableBeforeItems:
        "An active warehouse must be assigned to the current business unit before adding items.",
      noItems: "No Line Items Yet",
      noItemsDescription: "Add a line for each batch you are adjusting.",
      item: "Item",
      batch: "Batch",
      currentQty: "Current",
      adjustedQty: "Adjusted",
      difference: "Change",
      unitCost: "Unit Cost",
      totalValue: "Value",
      actions: "Actions",
      totalAdjustmentValue: "Total Value Impact",
      warehouseLockedHint: "Locked while lines exist",
      locationHint: "Posting creates missing batch locations in the selected bin.",
      draftLocationRequired:
        "Select a location for lines that need a batch location created at posting.",
      reselectBatchesForLocation:
        "Edit the marked lines and reselect their batches for this location.",
      batchLocationNeedsReview: "Reselect batch for this location",
      newBatchTag: "New",
      removeLine: "Remove Line",
      linesCount: "Lines",
      increasesCount: "Increases",
      decreasesCount: "Decreases",
      cancel: "Cancel",
      saving: "Saving...",
      updateAction: "Update Adjustment",
      createAction: "Create Adjustment",
      duplicateBatchLine:
        "This item and batch are already included. Edit the existing line instead.",
      stockAdjustmentLabel: "Stock Adjustment",
      printBatchMissing: "Post the adjustment to print labels for a new batch location.",
      printBatchSuccess: "{count} batch QR labels opened for printing.",
      printBatchError: "Failed to print batch QR labels.",
      batchPrintDialogTitle: "Print Batch QR Labels",
      batchPrintDialogDescription:
        "Print labels for batch {batch}, with an adjusted quantity of {quantity}.",
      batchLabelCount: "Number of labels",
      batchLabelCountHelp: "Enter a whole number from 1 to {max}.",
      invalidBatchLabelCount: "Enter a whole-number label count from 1 to {max}.",
      printBatchLabels: "Print Labels",
      printingBatchLabels: "Printing...",
      batchPrintUnit: "Unit",
      selectBatchPrintUnit: "Select a unit",
      batchPrintUnitHelp:
        "Each label's Qty uses the selected unit's Qty / Unit. The adjusted quantity is not divided.",
      batchPrintUnitLoadError: "Unit options could not be loaded. Try again before printing.",
      batchPrintUnitUnavailable: "This item has no active unit option available for printing.",
    },
    stockAdjustmentValidation: {
      adjustmentDateRequired: "Adjustment date is required",
      warehouseRequired: "Warehouse is required",
      reasonRequired: "Reason is required",
    },
    stockAdjustmentLineItemDialog: {
      editTitle: "Edit Stock Adjustment",
      createTitle: "New Stock Adjustment",
      editDescription: "Update the adjustment details below",
      createDescription: "Pick a batch and enter the change. The preview updates as you type.",
      itemLabel: "Inventory Item",
      chooseItem: "Choose an item to adjust",
      searchByCodeOrName: "Search by code or name...",
      batchEntryModeLabel: "Batch Source",
      existingBatchMode: "Existing Batch",
      newBatchMode: "New Batch",
      newBatchLocationRequired: "Select an adjustment location before creating a new batch.",
      batchLabel: "Batch",
      chooseBatch: "Choose a batch to adjust",
      chooseItemBeforeBatch: "Choose an item first",
      searchByBatchOrQr: "Search by batch or QR...",
      noBatches: "No batches found",
      loadingBatches: "Loading batches...",
      receivedDateLabel: "Received Date",
      expirationDateLabel: "Expiration Date (optional)",
      manualBatchCodeLabel: "New Batch Code",
      manualBatchCodePlaceholder: "Enter batch code",
      newBatchIncreaseOnlyHint: "Not available for a new batch",
      batchOptionMeta: "{qty} units at {location}",
      unassignedLocation: "Unassigned location",
      units: "units",
      increaseStock: "Increase Stock",
      decreaseStock: "Decrease Stock",
      quantityLabel: "Quantity",
      quantityPlaceholder: "0.00",
      unitCostLabel: "Unit Cost",
      newStockLevel: "New Stock Level",
      currentStock: "Current Stock",
      adjustment: "Adjustment",
      newStock: "New Stock",
      valueImpact: "Value Impact",
      valueImpactFormula: "{quantity} {uom} x {unitCost}",
      receivedOn: "Received {date}",
      onHandUnit: "{unit} On Hand",
      increaseStockHint: "Found, returned or recounted up",
      decreaseStockHint: "Damaged, lost or recounted down",
      stockPreview: "Stock Preview",
      previewEmpty:
        "Choose an item and batch to see on-hand stock before and after this adjustment.",
      before: "Before",
      after: "After",
      change: "Change",
      exceedsOnHand:
        "Only {available} {unit} on hand. Reduce the quantity by {excess} {unit} or switch to Increase Stock.",
      draftSaveHint: "Posting applies the stock change and creates any missing batch location.",
      cancel: "Cancel",
      updateAction: "Update Adjustment",
      createAction: "Add Adjustment",
    },
    stockAdjustmentLineItemValidation: {
      itemRequired: "Item is required",
      batchRequired: "Batch is required",
      uomRequired: "Unit of measure is required",
      currentQtyMin: "Current quantity cannot be negative",
      adjustedQtyMin: "Adjusted quantity cannot be negative",
      unitCostMin: "Unit cost cannot be negative",
      newBatchIncreaseOnly: "A new batch can only increase stock",
      batchLocationIncreaseRequired:
        "This batch has no stock at the selected location. Enter a positive increase from zero.",
      newBatchPositiveQuantity: "Enter a quantity greater than zero for the new batch",
      batchAlreadyExistsInWarehouse:
        "This batch code already exists in the selected warehouse. Use Existing Batch instead.",
      saveNotFound:
        "This adjustment is no longer available. Refresh the list and select another draft.",
      saveNotDraft: "This adjustment is no longer a draft. Refresh the list before making changes.",
      saveBusinessUnitRequired: "Select a business unit, then try saving again.",
      saveFieldsRequired:
        "Complete the adjustment type, date, warehouse, and reason before saving.",
      saveItemsRequired: "Add at least one item before saving.",
      saveWarehouseInvalid: "Select a warehouse belonging to the current business unit.",
      saveItemInvalid: "Review each adjustment item and its quantities and cost, then try again.",
      saveItemMissing: "An item is no longer available. Remove it and select an available item.",
      saveEnteredUnitInvalid:
        "The entered quantity or unit no longer matches the stock change. Reselect the unit and enter the quantity again.",
      saveUomInvalid:
        "A unit of measure is no longer available. Reselect the unit for the affected item.",
      saveBatchLocationInvalid:
        "The selected batch location is no longer valid. Reselect a batch in this warehouse.",
      saveBatchRequired: "Select an existing batch or enter a batch code for every item.",
      saveLocationRequired: "Select a warehouse location before adding a new batch.",
      saveLocationInvalid:
        "The selected location is not valid for this warehouse. Select another location.",
      saveForbidden:
        "You cannot save this adjustment. Check your business unit or ask an administrator for access.",
      saveWarehouseImmutable:
        "The warehouse cannot be changed. Create a new adjustment for the other warehouse.",
      saveFailed: "Could not save the stock adjustment. Review the details and try again.",
      postNoNetChange:
        "The adjustment has no net stock change. Review the quantities before posting.",
      postInsufficientStock:
        "There is insufficient unreserved stock. Review the batch quantities in the draft.",
      postForbidden:
        "You cannot post this adjustment. Check your business unit or ask an administrator for access.",
      postFailed: "Could not post the stock adjustment. Review the details and try again.",
      receivedDateInvalid: "Enter a valid received date for each new batch.",
      expirationDateInvalid: "Enter a valid expiration date or leave it blank for each new batch.",
      receivedDateConflict:
        "This batch already has a different received date. Use its original date or a different batch code.",
      batchAvailabilityCheckFailed:
        "The batch code could not be verified. Check your connection or change the code to retry.",
    },
    deliveryNotesPage: {
      title: "Delivery Notes",
      subtitle: "Manage DN lifecycle for stock transfer fulfillment",
      createDn: "Create DN",
      searchPlaceholder: "Search delivery notes...",
      previous: "Previous",
      next: "Next",
      pageOf: "Page {page} of {totalPages}",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      draft: "Draft",
      confirmed: "Confirmed",
      queuedForPicking: "Queued for Picking",
      pickingInProgress: "Picking in Progress",
      dispatchReady: "Dispatch Ready",
      dispatched: "Dispatched",
      received: "Received",
      voided: "Voided",
      dnNo: "DN No",
      requestedBy: "Requested By",
      fulfilledBy: "Fulfilled By",
      otherBusinessUnit: "Business Unit",
      pickList: "Pick List",
      status: "Status",
      actions: "Actions",
      emptyTitle: "No delivery notes found",
      emptyFilteredDescription: "Try adjusting your search or filters.",
      emptyDescription: "Create your first delivery note to get started.",
      noValue: "--",
      view: "View",
      generatingPdf: "Generating PDF...",
      printPdf: "Print PDF",
      confirm: "Confirm",
      queuePicking: "Queue Picking",
      dispatch: "Dispatch",
      receive: "Receive",
      void: "Void",
      createDialogTitle: "Create Delivery Note",
      createDialogDescription:
        "Select a requesting business unit, then allocate its approved request lines. Source warehouses are chosen automatically.",
      requestingBusinessUnit: "Requesting Business Unit",
      selectRequestingBusinessUnit: "Select requesting business unit",
      requestSourceBusinessUnit: "Request Source Business Unit",
      selectSourceBusinessUnit: "Select source business unit",
      fulfillmentMode: "Fulfillment Mode",
      selectFulfillmentMode: "Select fulfillment mode",
      transferToStore: "Transfer to Store",
      customerPickupWarehouse: "Customer Pickup (Warehouse)",
      fulfillmentModeHint:
        "Customer pickup skips destination inventory receive posting and uses direct pickup completion.",
      notes: "Notes",
      sourceBuLabel: "Source BU:",
      selectRequestingBuHint:
        "Select a requesting business unit to load its approved stock request lines",
      eligibleLabel: "Eligible:",
      selectedLabel: "Selected:",
      selectSourceBuHint: "Select a source business unit to load stock transfer lines",
      use: "Use",
      sr: "SR",
      item: "Item",
      requested: "Requested",
      qtyPerUnit: "Qty / Unit",
      totalQty: "Total Qty",
      allocatable: "Allocatable",
      allocated: "Allocated",
      availableLabel: "Available:",
      insufficientInventory: "Insufficient inventory for this allocation.",
      inventoryAvailabilityLoading: "Please wait for inventory availability to finish loading.",
      inventoryAvailabilityError:
        "Unable to load complete inventory availability. Retry before creating the delivery note.",
      retryInventoryAvailability: "Retry",
      allocationExceedsAvailable:
        "Allocated quantity for {item} exceeds the allowed maximum ({quantity}).",
      createSuccess: "Delivery note created",
      noEligibleLines: "No eligible stock transfer lines found for this source business unit",
      cancel: "Cancel",
      create: "Create",
      action: "Action",
      actionDescriptionFallback: "Review details and confirm action.",
      loadingDetails: "Loading details...",
      loadDetailsError: "Unable to load delivery note details.",
      source: "Source",
      sourceWarehouse: "Source warehouse",
      destination: "Destination",
      request: "Request",
      unit: "Unit",
      picked: "Picked",
      dispatchedQty: "Dispatched",
      assignPickers: "Assign Pickers",
      searchNameOrEmail: "Search name or email...",
      noPickersFound: "No pickers found",
      pickersSelected: "{count} picker(s) selected",
      pickingInstructions: "Picking Instructions",
      optionalPickingInstructions: "Optional picking instructions...",
      driverName: "Driver Name",
      enterDriverName: "Enter driver name",
      helperName: "Helper",
      enterHelperName: "Enter helper name",
      deliveryTime: "Time of Delivery",
      plateNumber: "Plate Number",
      enterPlateNumber: "Enter plate number",
      dispatchNotes: "Dispatch Notes",
      optionalDispatchNotes: "Optional dispatch notes...",
      receiveNotes: "Receive Notes",
      optionalReceiveNotes: "Optional receive notes...",
      voidReason: "Void Reason",
      voidReasonPlaceholder: "Please provide a reason for voiding this delivery note...",
      confirmCreatePickList: "Confirm Create Pick List",
      confirmDispatch: "Confirm Dispatch",
      confirmReceive: "Confirm Receive",
      confirmVoid: "Confirm Void",
      unknownWarehouse: "Unknown warehouse",
      receivingWarehousePending: "Receiving warehouse selected at receipt",
      receivingWarehouse: "Receiving Warehouse",
      receivingWarehouseHint:
        "Choose the inventory warehouse where the received stock will be stored.",
      receivingWarehouseRequired: "Select a receiving warehouse before starting receipt.",
      confirmStartReceiving: "Start Receiving",
      startReceivingSuccess: "Receiving started",
      startReceivingError: "Failed to start delivery note receiving",
      createError:
        "Unable to create delivery note. Please review allocated quantities and try again.",
      selectedBatchInsufficient:
        "A selected batch no longer has enough inventory. Reduce the allocation or edit the stock request batch.",
      wholePackageAllocation: "Allocate whole boxes or packages.",
      allocationChanged:
        "Stock requests were allocated while this form was open. Refresh and review the remaining quantities before trying again.",
      confirmTitle: "Confirm Delivery Note",
      queuePickingTitle: "Queue Picking",
      dispatchTitle: "Dispatch Delivery Note",
      receiveTitle: "Receive Delivery Note",
      voidTitle: "Void Delivery Note",
      confirmDescription: "Review the details below, then confirm this delivery note.",
      queuePickingDescription:
        "Review this delivery note, assign pickers, then create the pick list.",
      dispatchDescription:
        "Review the details and confirm dispatch. Dispatched quantities will use picked quantities.",
      receiveDescription: "Select the destination warehouse to begin receiving this delivery note.",
      voidDescription: "Review the details and confirm void.",
    },
    deliveryNoteReceivingScan: {
      invalidScan: "Check the scanned code and quantity.",
      scanFullQr:
        "This box ID could not be matched to an item. Scan the full QR code on the box to read its item details.",
      itemNotFound:
        "The QR code does not identify an available item. Check the label and scan again.",
      lookupFailed: "Could not identify the item. Try scanning again.",
      ambiguousUnit: "This code matches multiple item units. Scan the full QR code on the box.",
      ambiguousItem: "This code matches multiple items. Scan the full QR code on the box.",
      chooseDeliveryNoteLine: "Choose a delivery note line",
      chooseDeliveryNoteLineHint:
        "This scan matches more than one line. Choose the stock request and source warehouse for this box.",
      selectedDeliveryNoteLineInvalid:
        "The selected delivery note line no longer matches this scan. Refresh the note or scan the correct batch.",
      receivingScanForbidden:
        "You are not permitted to record receiving scans for this delivery note.",
      startReceivingFirst: "Start receiving before recording scans.",
      deliveryNoteLineQuantity: "{received} of {dispatched} received",
      scannedBatch: "Scanned batch {batch}",
      sourceBatchAmbiguous:
        "This batch code matches multiple source batches. Review the source batches before accepting this item.",
      invalidReceivingReview:
        "Check the receiving review notes and try again. Notes can contain up to 4,000 characters.",
      scanQuantityRequired: "The scanned code must include a positive quantity.",
      receivingScanRecorded: "Item received",
      receivingScanOverage: "Item received with overage noted",
      receivingScanUnexpected: "Unexpected item recorded for review",
      confirmReceivingOverage: "Confirm overage",
      confirmReceivingOverageHint:
        "This scan will put the item over the dispatched quantity. Confirm to record the overage.",
      deliveryNoteNotFound: "The delivery note could not be found.",
      unexpectedItemNotFound:
        "This unexpected item scan could not be found. Refresh and try again.",
      unexpectedItemReviewed:
        "This unexpected item has already been reviewed and can't be removed.",
      unexpectedItemReceivingClosed:
        "Unexpected items can only be removed while receiving is in progress.",
      unexpectedItemVoidFailed: "Could not remove the unexpected item. Refresh and try again.",
    },
    deliveryNoteDetailPage: {
      itemsAddedSuccess: "Delivery note items added and queued for picking",
      itemsAddFailed: "Failed to add delivery note items. Refresh and try again.",
      itemsAddForbidden: "You do not have permission to add items to this delivery note.",
      itemsAddNotFound: "The delivery note could not be found.",
      itemsAddNotDispatched: "Items can only be added after the delivery note is dispatched.",
      itemsAddBusinessUnitMismatch:
        "The stock request and delivery note business units do not match.",
      itemsAddInvalid: "Check the selected items and quantities, then try again.",
      itemsAddDuplicate: "A selected stock request item is already on this delivery note.",
      itemsAddIneligible: "A selected stock request is no longer eligible for allocation.",
      itemsAddQuantityExceeded: "An allocated quantity exceeds the remaining request quantity.",
      itemsAddPickerInvalid: "Select at least one valid picker.",
      itemsAddActivePickList: "Complete or cancel the active pick list before adding more items.",
      itemsAddInsufficientInventory:
        "There is not enough pickable inventory in the source warehouse.",
      loading: "Loading...",
      loadError: "Failed to load delivery note.",
      loadErrorDescription: "Refresh the page and try again.",
      title: "Delivery Note",
      confirm: "Confirm",
      queuePicking: "Queue Picking",
      void: "Void",
      status: "Status",
      fulfillingBusinessUnit: "Fulfilling Business Unit",
      requestingBusinessUnit: "Requesting Business Unit",
      linkedPickList: "Linked Pick List",
      otherBusinessUnit: "Other Business Unit",
      noValue: "--",
      totalItems: "Total Items",
      totalAllocated: "Total Allocated",
      totalShort: "Total Short",
      itemDetails: "Item Details",
      stockRequest: "Stock Transfer",
      item: "Item",
      sourceWarehouse: "Source warehouse",
      uom: "UOM",
      allocated: "Allocated",
      picked: "Picked",
      short: "Short",
      dispatchedQty: "Dispatched",
      expected: "Expected",
      variance: "Variance",
      actions: "Actions",
      pickingControl: "Picking Control",
      pickingControlDescription:
        "Picking progress and status transitions are managed on the Pick Lists page.",
      openPickLists: "Open Pick Lists",
      dispatchInformation: "Dispatch Information",
      driverName: "Driver Name",
      enterDriverName: "Enter driver name",
      helperName: "Helper",
      enterHelperName: "Enter helper name",
      deliveryTime: "Time of Delivery",
      plateNumber: "Plate Number",
      enterPlateNumber: "Enter plate number",
      driverSignature: "Driver Signature",
      required: "Required",
      dispatchNotes: "Dispatch Notes",
      optionalNotes: "Optional notes",
      dispatching: "Dispatching...",
      confirmDispatch: "Confirm Dispatch",
      receiveDelivery: "Receive Delivery",
      receivingNotes: "Receiving Notes",
      receiveNotes: "Receive Notes",
      discrepancyNotes: "Discrepancy Notes",
      receivedQuantities: "Received Quantities",
      qty: "Qty:",
      receiving: "Receiving...",
      confirmReceive: "Confirm Receive",
      receiveSuccess: "Delivery note received.",
      receiveFailed: "Could not receive the delivery note. Refresh and try again.",
      submitReceivingAction: "Submit Receiving",
      receiveDiscrepancyNotesRequired: "Enter discrepancy notes before submitting.",
      receiveBatchExpirationConflict:
        "The same batch has different received dates or expiration dates in the source and destination warehouses. Verify both batch records and correct any mismatch before retrying.",
      receiveLocationUnavailable:
        "The receiving warehouse or storage location is unavailable. Ask your warehouse administrator to check that both are active and the location can store stock, then try again.",
      receiveExpirationInvalid:
        "The recorded receiving date and category duration produce an invalid expiration date. Check the receiving date and shorten the duration in Item Categories if needed, then try again.",
      receiveForbidden:
        "You do not have permission to complete this receiving action. Ask an administrator to check your receiving access, then refresh and try again.",
      acceptUnexpectedItemSuccess: "Unexpected item accepted and posted to inventory.",
      acceptUnexpectedItemFailed: "Could not accept the unexpected item. Refresh and try again.",
      recordScanFailed: "Could not record the receiving scan. Try again.",
      acceptOverageSuccess: "Overage accepted and posted to inventory.",
      acceptOverageFailed: "Could not accept the overage. Refresh and try again.",
      voidInformation: "Void Information",
      voidReason: "Void Reason",
      voidDeliveryNote: "Void Delivery Note",
      reasonForVoidingOptional: "Reason for voiding (optional)",
      timeline: "Timeline",
      byUser: "by {user}",
      createPickList: "Create Pick List",
      createPickListDescription:
        "Assign pickers for {code}. Picker assignment is owned by the pick list.",
      assignPickers: "Assign Pickers",
      searchNameOrEmail: "Search name or email...",
      noMatchingUsers: "No matching users",
      pickersSelected: "{count} picker(s) selected",
      pickingInstructions: "Picking Instructions",
      optionalPickingInstructions: "Optional picking instructions...",
      cancel: "Cancel",
      creating: "Creating...",
      created: "Created",
      confirmed: "Confirmed",
      pickingStarted: "Picking Started",
      pickingCompleted: "Picking Completed",
      dispatched: "Dispatched",
      received: "Received",
      voided: "Voided",
      draft: "Draft",
      confirmedStatus: "Confirmed",
      queuedForPicking: "Queued For Picking",
      pickingInProgress: "Picking In Progress",
      dispatchReady: "Dispatch Ready",
      dispatchedStatus: "Dispatched",
      receivedStatus: "Received",
      voidedStatus: "Voided",
      lineState: "Line State",
      editQty: "Edit Qty",
      voidItem: "Void Item",
      addItems: "Add Items",
      addItemsDescription:
        "Add allocatable stock transfer items to this delivery note and create a new pick list.",
      adjustItem: "Adjust Dispatched Item",
      adjustItemDescription:
        "Reduce the dispatched quantity or set it to zero to void the line and reverse inventory.",
      newDispatchedQty: "New Dispatched Quantity",
      reason: "Reason",
      reasonOptional: "Reason (optional)",
      saveAdjustment: "Save Adjustment",
      savingAdjustment: "Saving...",
      pendingPicking: "Pending Picking",
      lineVoided: "Voided Line",
      searchItems: "Search stock transfers or items...",
      noAllocatableItems: "No allocatable stock transfer items available.",
      requestedQty: "Requested",
      availableQty: "Available",
      selectQtyToAdd: "Qty to Add",
      addSelectedItems: "Add Items and Create Pick List",
      creatingReplacementPickList: "Creating pick list...",
      receivingReviewPendingReview: "Pending Review",
      receivingReviewAccepted: "Accepted",
      receivingReviewRejected: "Rejected",
      receivingReviewResolved: "Resolved",
      reviewedAt: "Reviewed At",
      unknownItem: "Unknown item",
      unknownUnit: "Unknown unit",
      unknownStockRequest: "Unknown stock transfer",
    },
    pickListsPage: {
      title: "Pick Lists",
      subtitle: "Manage picker assignments, picking quantities, and status flow",
      searchPlaceholder: "Search pick lists, delivery notes, or assignees...",
      filterStatus: "Filter status",
      allStatuses: "All Statuses",
      pending: "Pending",
      inProgress: "In Progress",
      paused: "Paused",
      done: "Done",
      cancelled: "Cancelled",
      pickListNumber: "Pick List #",
      deliveryNote: "Delivery Note",
      status: "Status",
      assignees: "Assignees",
      created: "Created",
      actions: "Actions",
      emptyTitle: "No pick lists found",
      emptyFilteredDescription: "Try adjusting your search or filters.",
      emptyDescription: "Pick lists will appear here once created from delivery notes.",
      noValue: "--",
      noAssignees: "No assignees",
      viewDetails: "View Details",
      pickListDetails: "Pick List Details",
      deliveryNoteLabel: "Delivery Note:",
      statusLabel: "Status:",
      assignedPickers: "Assigned Pickers",
      unknown: "Unknown",
      pickListItems: "Pick List Items",
      item: "Item",
      pickLocation: "Pick Location",
      warehouse: "Warehouse",
      rack: "Rack",
      batch: "Batch",
      locationSku: "Location SKU",
      loadingDetails: "Loading pick list details",
      detailsLoadError: "Pick list details could not be loaded. Please try again.",
      uom: "UOM",
      allocated: "Allocated",
      picked: "Picked",
      short: "Short",
      cancelThisPickList: "Cancel this pick list",
      cancelReasonPlaceholder: "Cancel reason (optional)",
      cancelPickList: "Cancel Pick List",
    },
    reorderManagementPage: {
      title: "Reorder Management",
      subtitle:
        "Monitor stock levels, manage reorder suggestions, and configure automated restocking",
      noMatchingItemsForAlerts: "No matching items found for the selected alerts.",
      highPriority: "High Priority",
      mediumPriority: "Medium Priority",
      lowPriority: "Low Priority",
      pending: "Pending",
      approved: "Confirmed",
      rejected: "Rejected",
      ordered: "Ordered",
      critical: "Critical",
      warning: "Warning",
      info: "Info",
      itemsOk: "Items OK",
      adequatelyStocked: "Adequately stocked",
      lowStock: "Low Stock",
      belowReorderPoint: "Below reorder point",
      belowMinimumLevel: "Below minimum level",
      pendingOrders: "Pending Orders",
      awaitingApproval: "Awaiting approval",
      estimatedCost: "Est. Cost",
      totalReorderValue: "Total reorder value",
      reorderSuggestionsTab: "Reorder Suggestions ({count})",
      activeAlertsTab: "Active Alerts ({count})",
      activeAlertsSubTab: "Active ({count})",
      acknowledgedAlertsSubTab: "Acknowledged ({count})",
      configurationTab: "Configuration",
      reorderSuggestions: "Reorder Suggestions",
      reorderSuggestionsDescription:
        "Review and approve automatic reorder suggestions based on stock levels",
      noReorderSuggestions: "No reorder suggestions at this time",
      allItemsAdequatelyStocked: "All items are adequately stocked",
      itemCode: "Item Code",
      warehouse: "Warehouse",
      currentStock: "Current Stock",
      reorderPoint: "Reorder Point",
      suggestedQty: "Suggested Qty",
      estimatedCostShort: "Est. Cost",
      supplier: "Supplier",
      leadTime: "Lead Time",
      leadTimeDays: "{count} days",
      reason: "Reason",
      approve: "Approve",
      reject: "Reject",
      stockLevelAlerts: "Stock Level Alerts",
      stockLevelAlertsDescription:
        "Critical and warning alerts for items requiring immediate attention",
      createStockRequisition: "Create Stock Requisition",
      reorderAlertLineNote: "Created from reorder alert",
      severity: "Severity",
      item: "Item",
      stockLevel: "Stock Level",
      policySource: "Policy Source",
      message: "Message",
      action: "Action",
      noActiveAlerts: "No active alerts",
      noAcknowledgedAlerts: "No acknowledged alerts",
      acknowledgedAlertsDescription:
        "Acknowledged alerts will appear here while their alert condition remains active.",
      allStockLevelsAcceptable: "All stock levels are within acceptable ranges",
      selectAllAlerts: "Select all alerts",
      selectAlertFor: "Select alert for {itemName}",
      minLabel: "Min",
      reorderShort: "Reorder",
      acknowledge: "Acknowledge",
      unacknowledge: "Restore Alert",
      acknowledgedAt: "Acknowledged At",
      notAvailable: "N/A",
      seasonOverrideSource: "{season} override",
      itemDefaultSource: "Item default",
      seasonConfiguration: "Season Configuration",
      seasonConfigurationDescription:
        "Define date-effective reorder seasons. Active seasons are selected automatically by date.",
      seasonCode: "Season Code",
      seasonName: "Season Name",
      effectiveFrom: "Effective From",
      effectiveTo: "Effective To",
      priority: "Priority",
      active: "Active",
      inactive: "Inactive",
      addSeason: "Add Season",
      createNewSeason: "Create New Season",
      createNewSeasonDescription:
        "Define a seasonal period with custom reorder rules for specific items.",
      seasonCodePlaceholder: "e.g., SUMMER2024",
      seasonCodeHelp: "A unique identifier for this season",
      seasonNamePlaceholder: "e.g., Summer Season 2024",
      seasonNameHelp: "A descriptive name for this season",
      effectiveFromHelp: "Start date for this season",
      effectiveToHelp: "End date for this season",
      priorityHelp: "Higher priority seasons take precedence",
      seasonActiveHelp: "Only active seasons will apply reorder rules",
      cancel: "Cancel",
      creating: "Creating...",
      createSeason: "Create Season",
      seasonCodeAndNameRequired: "Season code and name are required",
      seasonEffectiveDateInvalid:
        "Effective from date must be before or equal to effective to date",
      seasonPriorityInvalid: "Priority must be a non-negative number",
      season: "Season",
      effectiveDates: "Effective Dates",
      itemsOverridden: "Items Overridden",
      actions: "Actions",
      status: "Status",
      loading: "Loading",
      loadingSeasons: "Loading seasons...",
      noSeasons: "No reorder seasons configured",
      noSeasonsConfigured: "No seasons configured. Create your first season above.",
      deleteSeason: "Delete season",
      deleteSeasonConfirm:
        'Are you sure you want to delete "{name}"? This will also delete all associated item policies.',
      seasonalReorderRules: "Seasonal reorder rules",
      seasonalReorderRulesDescription:
        "Manage seasons and their per-item reorder overrides in one place.",
      newSeason: "New Season",
      managePolicies: "Manage policies",
      seasonPolicyItemCount: "{count, plural, one {# item} other {# items}}",
      seasonalItemPolicies: "Seasonal Item Policies",
      seasonalItemPoliciesDescription:
        "Set per-item reorder overrides for a season. Inactive policies fall back to item defaults.",
      selectSeason: "Select season",
      selectItem: "Select item",
      searchItems: "Search items",
      noItemsFound: "No items found",
      seasonItemPolicyTitle: "{seasonName} - Item Reorder Policies",
      seasonItemPolicySubtitle: "{seasonCode} - {effectiveFrom} to {effectiveTo}",
      reorderLevel: "Reorder Level",
      reorderLevelPlaceholder: "e.g., 50",
      reorderQty: "Reorder Qty",
      reorderQuantityPlaceholder: "e.g., 100",
      reorderQuantity: "Reorder Quantity",
      unit: "Unit",
      selectUnit: "Select unit",
      qtyPerUnit: "Qty/Unit",
      baseReorderLevel: "Base reorder level",
      totalQty: "Total Qty",
      activeOnCreation: "Active on creation",
      createPolicy: "Create Policy",
      searchByItemNameOrCode: "Search by item name or code...",
      allStatus: "All Status",
      activeOnly: "Active Only",
      inactiveOnly: "Inactive Only",
      addPolicy: "Add Policy",
      clear: "Clear",
      clearFilters: "Clear Filters",
      policyResultsCount: "Showing {filtered} of {total} policies",
      policyTotalCount: "{count, plural, one {# policy total} other {# policies total}}",
      noMatchingPolicies: "No matching policies found",
      adjustPolicyFilters: "Try adjusting your search or filters",
      noItemPoliciesDefined: "No item policies defined",
      addPolicyEmptyHint: 'Click "Add Policy" above to create reorder overrides for this season',
      save: "Save",
      edit: "Edit",
      close: "Close",
      policyRequiredFieldsInvalid: "Please fill in all required fields with valid values",
      policyQuantityInvalid: "Reorder level must be non-negative and quantity must be positive",
      reorderLevelInvalid: "Reorder level must be a non-negative number",
      reorderQuantityInvalid: "Reorder quantity must be a positive number",
      policyUpdateFailed: "Failed to update policy",
      policyDeleteFailed: "Failed to delete policy",
      deleteItemPolicyConfirm: "Are you sure you want to delete this item policy?",
      noPolicies: "No seasonal item policies configured",
      deletePolicy: "Delete policy",
      seasonCreated: "Reorder season created",
      seasonCreateFailed: "Failed to create reorder season",
      policyCreated: "Seasonal reorder policy created",
      policyCreateFailed: "Failed to create seasonal reorder policy",
      seasonAndItemRequired: "Select a season and item first",
    },
    purchasingOverviewPage: {
      title: "Overview",
      subtitle: "Strategic and operational overview of purchasing",
      allWarehouses: "All Warehouses",
      refresh: "Refresh",
      warehouseOperations: "Warehouse Operations",
      warehouseOperationsDescription: "Live operational queues and capacity status",
      footerAutoRefresh:
        "Dashboard auto-refreshes every 2-5 minutes depending on the widget. Click refresh for immediate updates.",
    },
    purchasingOverviewWidgets: {
      anErrorOccurred: "An error occurred",
      notAvailable: "N/A",
      unknown: "Unknown",
      unknownSupplier: "Unknown Supplier",
      count: "Count",
      totalValue: "Total Value",
      pending: "Pending",
      approved: "Approved",
      rejected: "Rejected",
      ordered: "Ordered",
      submitted: "Submitted",
      fulfilled: "Fulfilled",
      cancelled: "Cancelled",
      partiallyFulfilled: "Partially Fulfilled",
      pendingDraft: "Draft",
      critical: "Critical",
      warning: "Warning",
      good: "Good",
      queue: "Queue",
      outstandingRequisitionsTitle: "Outstanding Requisitions",
      outstandingRequisitionsDescription: "Active stock requisitions pending fulfillment",
      failedLoadRequisitionsData: "Failed to load requisitions data",
      noOutstandingRequisitions: "No outstanding requisitions",
      allStockRequisitionsFulfilled: "All stock requisitions have been fulfilled",
      recentRequisitions: "Recent Requisitions",
      partial: "Partial",
      viewAllRequisitions: "View All Requisitions",
      expectedArrivalsThisWeekTitle: "Expected Arrivals This Week",
      upcomingDeliveriesSchedule: "Upcoming deliveries schedule",
      failedLoadArrivalsData: "Failed to load arrivals data",
      noExpectedArrivalsThisWeek: "No expected arrivals this week",
      checkBackLaterForUpdates: "Check back later for updates",
      totalDeliveries: "Total Deliveries",
      weeklySchedule: "Weekly Schedule",
      noDeliveries: "No deliveries",
      viewAllLoadLists: "View All Load Lists",
      incomingDeliveriesTitle: "Incoming Deliveries",
      deliveriesLinkedToStockRequisitions: "Deliveries linked to stock requisitions",
      failedLoadDeliveriesData: "Failed to load deliveries data",
      noIncomingDeliveries: "No incoming deliveries",
      noLoadListsWithLinkedRequisitions: "No load lists with linked requisitions",
      deliveries: "Deliveries",
      expectedDeliveries: "Expected Deliveries",
      sr: "SR",
      srs: "SRs",
      eta: "ETA",
      viewAllDeliveries: "View All Deliveries",
      delayedShipmentsTitle: "Delayed Shipments",
      shipmentsPastEstimatedArrivalDate: "Shipments past estimated arrival date",
      failedLoadDelayedShipments: "Failed to load delayed shipments",
      noDelayedShipments: "No delayed shipments",
      allDeliveriesOnTrack: "All deliveries are on track!",
      criticalDelaysAlert:
        "{count} critical delays (7+ days overdue). Immediate attention required.",
      overdueShipments: "Overdue Shipments",
      mostOverdueFirst: "Most Overdue First",
      expected: "Expected",
      daysLate: "{count} days late",
      viewAllDelayedShipments: "View All Delayed Shipments",
      todaysReceivingQueueTitle: "Today's Receiving Queue",
      loadListsArrivedToday: "Load lists that arrived today",
      failedLoadReceivingQueue: "Failed to load receiving queue",
      noItemsInReceivingQueue: "No items in receiving queue",
      noLoadListsArrivedToday: "No load lists arrived today",
      toReceive: "To Receive",
      arrived: "Arrived",
      start: "Start",
      resume: "Resume",
      viewAllReceiving: "View All Receiving",
      pendingApprovalsTitle: "Pending Confirmations",
      grnsAwaitingApproval: "GRNs awaiting confirmation",
      failedLoadPendingApprovals: "Failed to load pending confirmations",
      allCaughtUp: "All caught up!",
      noGrnsAwaitingApproval: "No GRNs awaiting confirmation",
      overdueGrnsAlert: "{count} GRNs have been pending for more than 24 hours",
      awaitingApprovalLabel: "Awaiting Confirmation",
      grns: "GRNs",
      loadList: "Load List",
      hoursShort: "{count} hrs",
      overdue: "Overdue",
      viewAllGrns: "View All GRNs",
      warehouseCapacityTitle: "Warehouse Capacity",
      spaceUtilizationMetrics: "Space utilization metrics",
      failedLoadCapacityData: "Failed to load capacity data",
      noCapacityDataAvailable: "No capacity data available",
      warehouseAtCapacityAlert:
        "Warehouse is at {value}% capacity. Consider expanding or optimizing storage.",
      unconfiguredRackCapacityAlert:
        "{count} storable locations have no maximum capacity and are excluded from utilization.",
      overCapacityRackAlert: "{count} locations are over their configured maximum capacity.",
      utilization: "Utilization",
      occupied: "Occupied",
      available: "Available",
      capacityUsed: "Capacity Used",
      remainingCapacity: "Remaining Capacity",
      configuredRacks: "Configured Locations",
      emptyRacks: "Empty",
      partialRacks: "Partially Occupied",
      fullRacks: "Full",
      unconfiguredRacks: "Not Configured",
      spaceRemaining: "Space Remaining",
      locationsRemaining: "{count} locations",
      recommendations: "Recommendations",
      reviewSlowMovingInventory: "Review slow-moving inventory",
      optimizeBinAssignments: "Optimize bin assignments",
      considerWarehouseExpansion: "Consider warehouse expansion",
      damagedItemsThisMonthTitle: "Damaged Items This Month",
      qualityIssuesAndValueImpact: "Quality issues and value impact",
      failedLoadDamagedItemsData: "Failed to load damaged items data",
      noDamagedItemsThisMonth: "No damaged items this month",
      excellentQualityRecord: "Excellent quality record!",
      highDamageCountDetected:
        "High damage count detected ({count} items). Review quality with suppliers.",
      bySupplier: "By Supplier",
      byType: "By Type",
      broken: "Broken",
      defective: "Defective",
      missing: "Missing",
      expired: "Expired",
      wrongItem: "Wrong Item",
      other: "Other",
      viewDamageReports: "View Damage Reports",
      activeRequisitionsTitle: "Active Requisitions",
      requisitionStatusBreakdown: "Requisition status breakdown",
      noActiveRequisitions: "No active requisitions",
      totalRequisitions: "Total Requisitions",
      statusDistribution: "Status Distribution",
      byStatus: "By Status",
      activeContainersTitle: "Active Containers",
      containersCurrentlyInTransit: "Containers currently in transit",
      failedLoadContainersData: "Failed to load containers data",
      noActiveContainers: "No active containers",
      allContainersReceived: "All containers have been received",
      inTransit: "In Transit",
      trackedContainers: "Tracked Containers",
      overdueLabel: "Overdue",
      confirmed: "Confirmed",
      viewAllContainers: "View All Containers",
    },
    suppliersPage: {
      title: "Supplier Master",
      subtitle: "Manage your supplier accounts and vendor relationships",
      createSupplier: "Create Supplier",
      searchPlaceholder: "Search suppliers...",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      statusActive: "Active",
      statusInactive: "Inactive",
      statusBlacklisted: "Blacklisted",
      code: "Code",
      supplier: "Supplier",
      contactPerson: "Contact Person",
      contactInfo: "Contact Info",
      location: "Location",
      paymentTerms: "Payment Terms",
      creditLimit: "Credit Limit",
      balance: "Balance",
      status: "Status",
      actions: "Actions",
      loadError: "Error loading suppliers. Please try again.",
      emptyTitle: "No suppliers found",
      emptyDescription: "Create your first supplier to get started.",
      paymentCod: "COD",
      paymentNet7: "Net 7",
      paymentNet15: "Net 15",
      paymentNet30: "Net 30",
      paymentNet45: "Net 45",
      paymentNet60: "Net 60",
      paymentNet90: "Net 90",
      editSupplier: "Edit supplier",
      deleteSupplier: "Delete supplier",
      deleteTitle: "Delete Supplier",
      deleteDescription:
        "Are you sure you want to delete {name}? This action cannot be undone. The supplier will be permanently removed from the system.",
      cancel: "Cancel",
      deleting: "Deleting...",
      delete: "Delete",
      deleteSuccess: "Supplier deleted successfully",
      deleteError: "Failed to delete supplier",
    },
    supplierForm: {
      editTitle: "Edit Supplier",
      createTitle: "Create New Supplier",
      editDescription: "Update the supplier information below",
      createDescription: "Fill in the supplier details below to create a new supplier",
      generalTab: "General",
      billingTab: "Billing",
      shippingTab: "Shipping",
      paymentTab: "Payment",
      bankTab: "Bank Details",
      supplierCodeLabel: "Supplier Code *",
      supplierCodePlaceholder: "SUPP-001",
      languageLabel: "Language *",
      selectLanguage: "Select language",
      statusLabel: "Status *",
      selectStatus: "Select status",
      supplierNameLabel: "Supplier Name *",
      supplierNamePlaceholder: "Enter supplier name",
      contactPersonLabel: "Contact Person *",
      contactPersonPlaceholder: "Enter contact person name",
      emailLabel: "Email *",
      emailPlaceholder: "supplier@email.com",
      phoneLabel: "Phone *",
      phonePlaceholder: "+63-2-8123-4567",
      mobileLabel: "Mobile",
      mobilePlaceholder: "+63-917-123-4567",
      websiteLabel: "Website",
      websitePlaceholder: "www.supplier.com",
      taxIdLabel: "Tax ID",
      taxIdPlaceholder: "TIN-123-456-789-000",
      billingAddressLabel: "Address *",
      shippingAddressLabel: "Address",
      addressPlaceholder: "Street address",
      cityLabel: "City *",
      cityPlaceholder: "City",
      stateLabel: "State/Province *",
      statePlaceholder: "State",
      postalCodeLabel: "Postal Code *",
      postalCodePlaceholder: "Postal code",
      countryLabel: "Country *",
      selectCountry: "Select country",
      sameAsBilling: "Same as billing address",
      paymentTermsLabel: "Payment Terms *",
      selectPaymentTerms: "Select payment terms",
      creditLimitLabel: "Credit Limit",
      creditLimitPlaceholder: "0.00",
      notesLabel: "Notes",
      notesPlaceholder: "Additional notes about this supplier",
      bankNameLabel: "Bank Name",
      bankNamePlaceholder: "Bank name",
      bankAccountNameLabel: "Account Name",
      bankAccountNamePlaceholder: "Account holder name",
      bankAccountNumberLabel: "Account Number",
      bankAccountNumberPlaceholder: "Account number",
      cancel: "Cancel",
      saving: "Saving...",
      updateAction: "Update Supplier",
      createAction: "Create Supplier",
      updateSuccess: "Supplier updated successfully",
      createSuccess: "Supplier created successfully",
      updateError: "Failed to update supplier",
      createError: "Failed to create supplier",
      missingCompanyInfo: "User company information not available",
      statusActive: "Active",
      statusInactive: "Inactive",
      statusBlacklisted: "Blacklisted",
      languageEnglish: "English",
      languageChinese: "Chinese",
      paymentCod: "Cash on Delivery",
      paymentNet7: "Net 7",
      paymentNet15: "Net 15",
      paymentNet30: "Net 30",
      paymentNet45: "Net 45",
      paymentNet60: "Net 60",
      paymentNet90: "Net 90",
      countryPhilippines: "Philippines",
      countryUsa: "USA",
      countryChina: "China",
      countryJapan: "Japan",
      countrySingapore: "Singapore",
      countryMalaysia: "Malaysia",
      countryThailand: "Thailand",
    },
    supplierValidation: {
      codeRequired: "Supplier code is required",
      nameRequired: "Supplier name is required",
      contactPersonRequired: "Contact person is required",
      invalidEmail: "Invalid email address",
      phoneRequired: "Phone number is required",
      billingAddressRequired: "Billing address is required",
      cityRequired: "City is required",
      stateRequired: "State is required",
      postalCodeRequired: "Postal code is required",
      countryRequired: "Country is required",
      creditLimitMin: "Credit limit must be zero or greater",
    },
    stockRequisitionsPage: {
      title: "Stock Requisitions",
      subtitle: "Manage stock requisitions for your suppliers",
      createAction: "Create Stock Requisition",
      searchPlaceholder: "Search by SR number or notes...",
      statusPlaceholder: "Status",
      supplierPlaceholder: "Supplier",
      allStatus: "All Status",
      allSuppliers: "All Suppliers",
      draft: "Draft",
      submitted: "Submitted",
      partiallyFulfilled: "Partially Fulfilled",
      fulfilled: "Fulfilled",
      cancelled: "Cancelled",
      srNumber: "SR Number",
      supplier: "Supplier",
      requisitionDate: "Requisition Date",
      requiredBy: "Required By",
      totalAmount: "Total Amount",
      status: "Status",
      createdBy: "Created By",
      actions: "Actions",
      loadError: "Error loading stock requisitions. Please try again.",
      emptyTitle: "No stock requisitions found",
      emptyDescription: "Create your first stock requisition to get started.",
      filters: "Filters",
      clearAllFilters: "Clear All Filters",
      moreActions: "More Actions",
      view: "View",
      edit: "Edit",
      send: "Send",
      print: "Print",
      printSuccess: "Print preview opened",
      printError: "Failed to print stock requisition",
      delete: "Delete",
      sendTitle: "Send Stock Requisition",
      sendDescription:
        "Are you sure you want to send this stock requisition? Once sent, it cannot be edited.",
      sending: "Sending...",
      submitSuccess: "Stock Requisition submitted successfully",
      submitError: "Failed to submit stock requisition",
      deleteTitle: "Delete Stock Requisition",
      deleteDescription:
        "Are you sure you want to delete {number}? This action cannot be undone. The stock requisition will be permanently removed from the system.",
      cancel: "Cancel",
      cancelTitle: "Cancel Stock Requisition",
      cancelDescription:
        "Are you sure you want to cancel this stock requisition? This action cannot be undone.",
      cancelling: "Cancelling...",
      cancelSuccess: "Stock Requisition cancelled successfully",
      cancelError: "Failed to cancel stock requisition",
      deleting: "Deleting...",
      deleteSuccess: "Stock Requisition deleted successfully",
      deleteError: "Failed to delete stock requisition",
      unknownSupplier: "Unknown Supplier",
      unknownItem: "Unknown Item",
      na: "N/A",
      noValue: "--",
    },
    purchaseOnOrderPage: {
      title: "On Order",
      subtitle: "Items still pending from suppliers",
      searchPlaceholder: "Search supplier, SR number, item code, or item name...",
      supplierPlaceholder: "Supplier",
      allSuppliers: "All Suppliers",
      searchSupplier: "Search supplier...",
      noSuppliersFound: "No suppliers found",
      loadingSuppliers: "Loading suppliers...",
      clearSupplier: "Clear supplier filter",
      statusPanelLabel: "Delivery Status",
      awaitingDelivery: "Awaiting Delivery",
      partiallyReceived: "Partially Received",
      supplier: "Supplier",
      srNumber: "SR No.",
      item: "Item",
      ordered: "Ordered",
      received: "Received",
      outstanding: "Outstanding",
      expectedDelivery: "Expected Delivery",
      expectedFrom: "Expected delivery from",
      expectedTo: "Expected delivery to",
      actions: "Actions",
      view: "View",
      loadError: "Error loading on-order items. Please try again.",
      emptyTitle: "No on-order items found",
      emptyAwaitingDeliveryDescription:
        "Items awaiting delivery will appear here once stock requisitions are submitted.",
      emptyPartiallyReceivedDescription:
        "Items appear here once part of a requisitioned quantity has been received.",
      noValue: "--",
    },
    stockRequisitionPage: {
      createTitle: "New Stock Requisition",
      createDescription: "Request stock from a supplier. The SR number is assigned when you save.",
      editTitle: "Edit {code}",
      editDescription: "Changes apply when you save.",
      viewDescription: "Requested from {supplier}",
      loading: "Loading stock requisition...",
      loadError: "Failed to load stock requisition.",
      notFound: "Stock requisition not found.",
      notEditable:
        "This stock requisition can't be edited. Only draft requisitions can be changed, and only by users with edit access.",
      viewStockRequisition: "View Stock Requisition",
      backToStockRequisitions: "Back to Stock Requisitions",
      statusDraft: "Draft",
      statusSubmitted: "Submitted",
      statusPartiallyFulfilled: "Partially Fulfilled",
      statusFulfilled: "Fulfilled",
      statusCancelled: "Cancelled",
      requestTitle: "Request",
      requestDescription: "Which supplier to order from and when the stock is needed.",
      notesTitle: "Notes",
      notesDescription: "Anything the supplier or team should know.",
      notesPlaceholder: "Delivery instructions, packaging, substitutions...",
      itemsTitle: "Items",
      supplier: "Supplier",
      selectSupplier: "Select supplier",
      searchSupplier: "Search suppliers",
      noSupplierFound: "No supplier found.",
      loadingSuppliers: "Loading suppliers...",
      businessUnit: "Business Unit",
      requisitionDate: "Requisition Date",
      requiredByDate: "Required By",
      notProvided: "Not provided",
      noItemsTitle: "No Items Yet",
      noItemsDescription: "Add at least one item using the New Item row above.",
      noItemsViewDescription: "This stock requisition has no items.",
      mixedCurrencyNotAllowed:
        "Stock requisitions cannot mix currencies. Create separate requisitions per currency.",
      lineItemsRequired: "Add at least one item before saving.",
      duplicatePackSaveError: "Remove the repeated pack option before saving.",
      packUnavailable:
        "A pack option is no longer available. Remove its line and add an active pack option.",
      supplierUnavailable:
        "This supplier is no longer available. Select another supplier and try again.",
      invalidSaveRequest:
        "Review the requisition dates, quantities, and costs before saving again.",
      summaryTitle: "Summary",
      summaryStatus: "Status",
      summarySupplier: "Supplier",
      summaryRequested: "Requested",
      summaryRequiredBy: "Required By",
      summaryItems: "Items",
      total: "Total",
      unsavedChanges: "Unsaved Changes",
      createAction: "Create Stock Requisition",
      saveChanges: "Save Changes",
      saving: "Saving...",
      cancel: "Cancel",
      discardChanges: "Discard Changes",
      createNote: "Saves as a draft. Send it to the supplier when it's ready.",
      pendingEntryNote: "The item in New Item isn't added yet and won't be saved.",
      createdBy: "Created by {name} · {date}",
      createSuccess: "Stock requisition created",
      updateSuccess: "Stock requisition updated",
      saveError: "Failed to save stock requisition",
      noValue: "--",
      edit: "Edit",
      send: "Send",
      sendHint: "Once sent, it can no longer be edited.",
      print: "Print",
      downloadPdf: "Download PDF",
      sendTitle: "Send Stock Requisition",
      sendDescription: "Send this stock requisition? Once sent, it cannot be edited.",
      sending: "Sending...",
      submitSuccess: "Stock requisition sent",
      submitError: "Failed to send stock requisition",
      pdfSuccess: "PDF downloaded successfully",
      pdfError: "Failed to generate PDF",
      printSuccess: "Print preview opened",
      printError: "Failed to print stock requisition",
      unknownSupplier: "Unknown Supplier",
      unknownItem: "Unknown Item",
      na: "N/A",
    },
    documentLines: {
      itemsTitle: "Items",
      newItemTitle: "New Item",
      newItemHint: "Unit cost is per base unit · <kbd>Enter</kbd> adds the line",
      item: "Item",
      searchItem: "Search item by code or name...",
      noItemFound: "No item found.",
      loadingItems: "Loading items...",
      unit: "Unit",
      selectUnit: "Select item",
      qtyPerUnit: "{qty} per {unit}",
      qty: "Qty",
      totalQty: "Total Qty",
      receivedQty: "Received",
      damagedQty: "Damaged",
      shortageQty: "Shortage",
      fulfilledQty: "Fulfilled",
      outstandingQty: "Outstanding",
      unitCost: "Unit Cost",
      lineTotal: "Line Total",
      actions: "Actions",
      addLine: "Add",
      lineAdded: "Added {code}",
      removeLine: "Remove {code}",
      notSaved: "Not Saved",
      total: "Total",
      itemRequired: "Select an item to add.",
      duplicatePackNotAllowed:
        "{code} already has a line for {unit}. Choose a different pack or remove the existing line.",
      unitRequired: "Select an active unit, or choose another item if no units are available.",
      quantityRequired: "Enter a quantity greater than zero with up to 2 decimal places.",
      unitCostRequired: "Enter a unit cost of zero or more.",
      noValue: "--",
      batch: "Batch",
      autoBatch: "Auto (FIFO)",
      deliveredQty: "Delivered",
      newItemHintQuantityOnly: "<kbd>Enter</kbd> adds the line",
    },
    stockRequisitionValidation: {
      supplierRequired: "Supplier is required",
      requisitionDateRequired: "Requisition date is required",
    },
    purchaseOrdersPage: {
      title: "Purchase Orders",
      subtitle: "Manage purchase orders from suppliers",
      createAction: "Create Purchase Order",
      searchPlaceholder: "Search purchase orders...",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      draft: "Draft",
      submitted: "Submitted",
      approved: "Approved",
      inTransit: "In Transit",
      partiallyReceived: "Partially Received",
      received: "Received",
      cancelled: "Cancelled",
      loadError: "Error loading purchase orders. Please try again.",
      emptyTitle: "No purchase orders found",
      emptyDescription: "Create your first purchase order to get started.",
      poNumber: "PO Number",
      supplier: "Supplier",
      orderDate: "Order Date",
      expectedDelivery: "Expected Delivery",
      status: "Status",
      totalAmount: "Total Amount",
      actions: "Actions",
      view: "View",
      edit: "Edit",
      submit: "Submit",
      approve: "Approve",
      cancel: "Cancel",
      delete: "Delete",
      receiveGoods: "Receive Goods",
      complete: "Complete",
      submitTitle: "Submit Purchase Order",
      submitDescription:
        "Are you sure you want to submit {code}? Once submitted, the order will require approval before processing.",
      submitting: "Submitting...",
      approveTitle: "Approve Purchase Order",
      approveDescription:
        "Are you sure you want to approve {code}? Once approved, the order can be processed and received.",
      approving: "Approving...",
      cancelTitle: "Cancel Purchase Order",
      cancelDescription:
        "Are you sure you want to cancel {code}? This action cannot be undone and the order will be marked as cancelled.",
      goBack: "Go Back",
      cancelling: "Cancelling...",
      cancelOrder: "Cancel Order",
      completeTitle: "Complete Purchase Order",
      completeDescription:
        "Mark {code} as received? This will close the order even if it is partially received.",
      completing: "Completing...",
      deleteTitle: "Delete Purchase Order",
      deleteDescription:
        "Are you sure you want to delete {code}? This action cannot be undone and the order will be permanently removed from the system.",
      deleting: "Deleting...",
      submitSuccess: "Purchase order submitted successfully",
      submitError: "Failed to submit purchase order",
      approveSuccess: "Purchase order approved successfully",
      approveError: "Failed to approve purchase order",
      cancelSuccess: "Purchase order cancelled successfully",
      cancelError: "Failed to cancel purchase order",
      completeSuccess: "Purchase order marked as received",
      completeError: "Failed to complete purchase order",
      deleteSuccess: "Purchase order deleted successfully",
      deleteError: "Failed to delete purchase order",
    },
    purchaseOrderForm: {
      editTitle: "Edit Purchase Order",
      createTitle: "Create New Purchase Order",
      editDescription: "Update purchase order details and line items.",
      createDescription: "Fill in the purchase order details and add line items.",
      generalTab: "General",
      itemsTab: "Line Items ({count})",
      notesTab: "Notes",
      generalTabError: "Please fill in all required fields in the General tab",
      supplierLabel: "Supplier *",
      selectSupplier: "Select a supplier",
      orderDateLabel: "Order Date *",
      expectedDeliveryDateLabel: "Expected Delivery Date *",
      deliveryAddressTitle: "Delivery Address",
      streetAddressLabel: "Street Address *",
      streetAddressPlaceholder: "Street address",
      cityLabel: "City *",
      cityPlaceholder: "City",
      stateLabel: "State/Province *",
      statePlaceholder: "State",
      postalCodeLabel: "Postal Code *",
      postalCodePlaceholder: "Postal code",
      countryLabel: "Country *",
      countryPlaceholder: "Country",
      lineItemsTitle: "Line Items",
      lineItemsDescription: "Manage items to purchase in this order",
      addItem: "Add Item",
      noItemsTitle: "No items added yet.",
      noItemsDescription: 'Click "Add Item" to get started.',
      item: "Item",
      qty: "Qty",
      unit: "Unit",
      rate: "Rate",
      discount: "Disc %",
      tax: "Tax %",
      total: "Total",
      actions: "Actions",
      totalsTitle: "Totals",
      subtotal: "Subtotal:",
      discountAmount: "Discount:",
      taxAmount: "Tax:",
      totalAmount: "Total:",
      internalNotes: "Internal Notes",
      cancel: "Cancel",
      saving: "Saving...",
      updateAction: "Update Purchase Order",
      createAction: "Create Purchase Order",
      lineItemsRequired: "Please add at least one line item",
      updateSuccess: "Purchase order updated successfully",
      createSuccess: "Purchase order created successfully",
      updateError: "Failed to update purchase order",
      createError: "Failed to create purchase order",
      noUnit: "—",
    },
    purchaseOrderLineItemDialog: {
      editTitle: "Edit Line Item",
      createTitle: "Add Line Item",
      editDescription: "Update the line item details.",
      createDescription: "Fill in the details for the new line item.",
      itemLabel: "Item *",
      selectItem: "Select an item",
      searchItem: "Search item...",
      searchByCodeOrName: "Search by code or name...",
      noItemFound: "No item found.",
      onHand: "On hand",
      available: "Available",
      quantityLabel: "Quantity *",
      rateLabel: "Rate *",
      discountLabel: "Discount %",
      taxLabel: "Tax %",
      subtotal: "Subtotal:",
      discount: "Discount:",
      tax: "Tax:",
      lineTotal: "Line Total:",
      cancel: "Cancel",
      updateAction: "Update Item",
      createAction: "Add Item",
    },
    purchaseOrderViewDialog: {
      title: "Purchase Order Details",
      orderCode: "PO #{code}",
      supplierInformation: "Supplier Information",
      name: "Name:",
      code: "Code:",
      email: "Email:",
      phone: "Phone:",
      orderDetails: "Order Details",
      orderDate: "Order Date:",
      expectedDelivery: "Expected Delivery:",
      approvedOn: "Approved On:",
      na: "N/A",
      deliveryAddress: "Delivery Address",
      lineItems: "Line Items",
      item: "Item",
      quantity: "Quantity",
      unit: "Unit",
      rate: "Rate",
      discount: "Discount",
      tax: "Tax",
      total: "Total",
      received: "Received",
      subtotal: "Subtotal:",
      taxAmount: "Tax:",
      discountAmount: "Discount:",
      totalAmount: "Total:",
      notes: "Notes",
      goodsReceived: "Goods Received ({count})",
      receivedOn: "Received on {date}",
      atWarehouse: " at {warehouse}",
      supplierInvoice: "Supplier Invoice: {number}",
      supplierInvoiceWithDate: "Supplier Invoice: {number} ({date})",
      ordered: "Ordered",
      close: "Close",
      print: "Print",
      draft: "Draft",
      submitted: "Submitted",
      approved: "Approved",
      inTransit: "In Transit",
      partiallyReceived: "Partially Received",
      receivedStatus: "Received",
      cancelled: "Cancelled",
      noUnit: "—",
    },
    receiveGoodsDialog: {
      title: "Receive Goods",
      description: "Receive items from Purchase Order {code}",
      supplier: "Supplier",
      orderDate: "Order Date",
      expectedDelivery: "Expected Delivery",
      status: "Status",
      warehouseLabel: "Warehouse *",
      selectWarehouse: "Select warehouse",
      locationLabel: "Location",
      selectLocation: "Select location",
      selectWarehouseFirst: "Select warehouse first",
      receiptDateLabel: "Receipt Date *",
      supplierInvoiceNumberLabel: "Supplier Invoice Number",
      supplierInvoiceNumberPlaceholder: "INV-001",
      supplierInvoiceDateLabel: "Supplier Invoice Date",
      batchLabel: "Batch",
      batchPlaceholder: "Batch reference",
      itemsToReceive: "Items to Receive",
      item: "Item",
      ordered: "Ordered",
      alreadyReceived: "Already Received",
      remaining: "Remaining",
      receiveNow: "Receive Now *",
      notesLabel: "Notes",
      notesPlaceholder: "Any notes about the receipt...",
      fixErrors: "Please fix the following errors:",
      itemError: "Item {index}: {message}",
      receiveAction: "Receive Goods",
      receiving: "Receiving...",
      cancel: "Cancel",
      lineItemRequired: "Please enter quantities to receive for at least one item",
      success: "Goods received successfully! Stock levels updated.",
      error: "Failed to receive goods",
      draft: "Draft",
      submitted: "Submitted",
      approved: "Approved",
      inTransit: "In Transit",
      partiallyReceived: "Partially Received",
      received: "Received",
      cancelled: "Cancelled",
    },
    purchaseOrderValidation: {
      supplierRequired: "Supplier is required",
      orderDateRequired: "Order date is required",
      expectedDeliveryDateRequired: "Expected delivery date is required",
      deliveryAddressRequired: "Delivery address is required",
      cityRequired: "City is required",
      stateRequired: "State is required",
      countryRequired: "Country is required",
      postalCodeRequired: "Postal code is required",
      itemRequired: "Item is required",
      quantityMin: "Quantity must be greater than 0",
      rateMin: "Rate cannot be negative",
      uomRequired: "Unit of measure is required",
      warehouseRequired: "Warehouse is required",
      receiptDateRequired: "Receipt date is required",
      quantityNonNegative: "Quantity cannot be negative",
    },
    purchaseReceiptsPage: {
      title: "Purchase Receipts",
      subtitle: "Receive and manage incoming goods from purchase orders",
      searchPlaceholder: "Search receipts...",
      statusPlaceholder: "Status",
      allStatus: "All Status",
      draft: "Draft",
      received: "Received",
      cancelled: "Cancelled",
      receiptCode: "Receipt Code",
      purchaseOrder: "Purchase Order",
      supplier: "Supplier",
      warehouse: "Warehouse",
      batch: "Batch",
      receiptDate: "Receipt Date",
      totalValue: "Total Value",
      status: "Status",
      actions: "Actions",
      loadError: "Error loading purchase receipts. Please try again.",
      emptyTitle: "No purchase receipts found",
      emptyDescription: "Receive goods from approved purchase orders to get started.",
      batchPrefix: "Batch: {batch}",
      noValue: "--",
      view: "View",
      delete: "Delete",
      deleteTitle: "Delete Receipt",
      deleteDescription:
        "Are you sure you want to delete {code}? This action cannot be undone. The receipt will be permanently removed from the system.",
      cancel: "Cancel",
      deleting: "Deleting...",
      deleteSuccess: "Receipt deleted successfully",
      deleteError: "Failed to delete receipt",
    },
    purchaseReceiptViewDialog: {
      title: "Purchase Receipt Details",
      receiptCode: "GRN #{code}",
      supplierInformation: "Supplier Information",
      name: "Name:",
      code: "Code:",
      receiptDetails: "Receipt Details",
      purchaseOrder: "Purchase Order:",
      receiptDate: "Receipt Date:",
      batch: "Batch:",
      warehouse: "Warehouse:",
      supplierInvoice: "Supplier Invoice",
      invoiceNumber: "Invoice Number:",
      invoiceDate: "Invoice Date:",
      receivedItems: "Received Items",
      item: "Item",
      ordered: "Ordered",
      received: "Received",
      unit: "Unit",
      rate: "Rate",
      totalValue: "Total Value",
      notes: "Notes",
      close: "Close",
      print: "Print GRN",
      draft: "Draft",
      receivedStatus: "Received",
      cancelled: "Cancelled",
      noUnit: "—",
      noValue: "—",
    },
    purchaseReceiptDetailPage: {
      receiptNotFound: "Receipt Not Found",
      receiptNotFoundDescription: "The goods receipt you're looking for doesn't exist.",
      goodsReceiptDetails: "Goods Receipt Details",
      print: "Print",
      export: "Export",
      receiptInformation: "Receipt Information",
      receiptId: "Receipt ID",
      status: "Status",
      purchaseOrder: "Purchase Order",
      receivedBy: "Received By",
      receiptDate: "Receipt Date",
      deliveryDate: "Delivery Date",
      batch: "Batch",
      warehouse: "Warehouse",
      notes: "Notes",
      supplierInformation: "Supplier Information",
      supplierName: "Supplier Name",
      supplierCode: "Supplier Code",
      address: "Address",
      contact: "Contact",
      totalItems: "Total Items",
      orderedQuantity: "Ordered Quantity",
      receivedQuantity: "Received Quantity",
      ofTotal: "of total",
      totalValue: "Total Value",
      receiptItems: "Receipt Items",
      receiptItemsDescription: "Items included in this goods receipt",
      productCode: "Product Code",
      productName: "Product Name",
      orderedQty: "Ordered Qty",
      receivedQty: "Received Qty",
      unit: "Unit",
      unitPrice: "Unit Price",
      totalPrice: "Total Price",
      completed: "Completed",
      partial: "Partial",
      pending: "Pending",
      received: "Received",
      noValue: "—",
    },
    expiredBatchesReport: {
      title: "Expired Batches",
      description:
        "Batches expired before the selected date with stock on hand. Exhausted batches are excluded.",
      asOf: "Expired before",
      groupBy: "Group by",
      item: "Item",
      batch: "Batch",
      warehouse: "Warehouse",
      category: "Category",
      expiration: "Expiration Date",
      daysExpired: "Days Expired",
      onHand: "On Hand",
      reserved: "Reserved",
      available: "Available",
      unit: "Unit",
      summary: "{count} expired batches before {date}",
      empty: "No expired batches with stock match these filters.",
      loadError: "Could not load the report. Check the date and try again.",
      tooLarge:
        "More than 500 batch rows match this PDF. Narrow the item, warehouse, or category filters.",
      itemSubtotal: "Item Subtotal",
      batchSubtotal: "Batch Subtotal",
      generatedAt: "Generated At",
    },
    inventoryBoxCountReport: {
      category: "Category",
      businessUnit: "Business Unit",
      allBusinessUnits: "All accessible business units",
      businessUnitsLoadError: "Could not load business units.",
      retryBusinessUnits: "Retry loading business units",
      calculationUnit: "Unit",
      unitNameWithCode: "{name} ({code})",
      selectCalculationUnit: "Select unit",
      searchCalculationUnits: "Search by unit name or code",
      noCalculationUnits: "No matching units.",
      loadingCalculationUnits: "Loading units…",
      calculationUnitsLoadError: "Could not load units.",
      retryCalculationUnits: "Retry loading units",
      generatedAtLine: "Generated At: {date}",
      sortedByItemName: "Sorted By Item Name",
      totalFullPackingUnits: "{kind, select, box {Total Full Boxes} other {Total Full {code}}}",
      reportedItems: "Reported Items",
      excludedItems:
        "{kind, select, box {Excluded · No Box Size} other {Excluded · No {code} Size}}",
      fullPackingUnitsNote:
        "{kind, select, box {For each item, divide on-hand stock by its largest active box size and round down for full boxes. Loose units are the remainder.} other {For each item, divide on-hand stock by its largest active {code} size and round down for full units. Loose units are the remainder.}}",
      item: "Item",
      onHand: "On Hand",
      qtyPerPackingUnit: "{kind, select, box {Qty per Box} other {Qty per {code}}}",
      looseUnits: "Loose Units",
      empty:
        "{kind, select, box {No items in this category have an active box size.} other {No items in this category have an active {code} size.}}",
      tooLarge: "This report exceeds the 5,000-item PDF limit. Choose a smaller category.",
      categoryNotFound: "This category is unavailable. Choose another category and try again.",
      packingUnitNotFound: "This unit is unavailable. Choose another unit and try again.",
      forbidden:
        "You don’t have report access for this business unit. Choose an accessible business unit.",
      invalidFilters: "Check the category, business unit, and selected unit, then try again.",
      previewTimeout: "The PDF took too long to generate. Try again or choose a smaller category.",
      loadError: "Could not generate the Stock Count by Unit report. Try again.",
      cancelPreview: "Cancel Preview",
    },
    reportsPage: {
      expiredBatchesName: "Expired Batches",
      expiredBatchesDescription: "Expired batches with stock, grouped by item or batch.",
      expiredBatchesValue: "Find expired stock for review and removal.",
      title: "Reports Directory",
      subtitle: "Comprehensive reporting suite for business intelligence and operational insights",
      totalReports: "Total Reports",
      totalReportsDescription: "Across {count} categories",
      availableNow: "Available Now",
      availableNowDescription: "Ready to use",
      comingSoon: "Coming Soon",
      comingSoonDescription: "In our roadmap",
      searchPlaceholder: "Search reports...",
      allReports: "All Reports",
      available: "Available",
      inDevelopment: "In Development",
      openReport: "Open Report",
      generate: "Generate",
      preview: "Preview",
      cancel: "Cancel",
      print: "Print",
      downloadPdf: "Download PDF",
      reportSettings: "Report Settings",
      pdfPreview: "PDF Preview",
      previewRowCount: "{count} rows ready for preview",
      generatedAt: "Generated At",
      loadingReportData: "Loading report data...",
      previewPlaceholder: "Set your report filters, then click Preview to generate the PDF.",
      generatingPreview: "Generating PDF preview...",
      previewDialogTitle: "Preview {report}",
      previewDialogDescription:
        "Set report filters, then preview the generated PDF before exporting or printing.",
      previewFrameTitle: "{report} PDF Preview",
      valueLabel: "Value",
      noReportsFound: "No reports found",
      noReportsFoundDescription: "Try adjusting your search query",
      roadmapTitle: "Report Development Roadmap",
      roadmapDescription:
        'We\'re continuously expanding our reporting capabilities. Reports marked as "Coming Soon" are prioritized based on business impact and will be delivered in phases over the next 12-15 months. Critical and high-priority reports will be implemented first.',
      inventoryName: "Inventory & Warehouse",
      inventoryDescription: "Optimize stock levels, reduce waste, and improve warehouse efficiency",
      stockReportsName: "Stock Reports",
      stockReportsDescription:
        "Stock movement and valuation analysis with comprehensive inventory metrics",
      stockReportsValue: "Complete inventory visibility",
      stockAgingName: "Stock Aging Report",
      stockAgingDescription:
        "Identify slow-moving and obsolete inventory to optimize working capital",
      stockAgingValue: "15-25% reduction in obsolete inventory",
      inventoryReportName: "Inventory Report",
      inventoryReportDescription:
        "Review warehouse stock balances by item, category, status, and warehouse",
      inventoryReportValue:
        "Operational visibility into on-hand, allocated, and available warehouse stock",
      inventoryBoxCountName: "Stock Count by Unit",
      inventoryBoxCountDescription:
        "Count full boxes or other selected units on hand by item category and business unit.",
      inventoryBoxCountValue:
        "Review full and loose quantities using each item’s largest size for the selected unit.",
      fastMovingProductsName: "Fast Moving Products",
      fastMovingProductsDescription:
        "Rank products by sales velocity, sold quantity, and revenue for the selected period",
      fastMovingProductsValue: "Better replenishment focus and demand visibility",
      slowMovingProductsName: "Slow Moving Products",
      slowMovingProductsDescription:
        "Identify stocked products with low or zero sales movement during the selected period",
      slowMovingProductsValue: "Reduce dead stock and working-capital drag",
      stockTurnoverName: "Stock Turnover Report",
      stockTurnoverDescription:
        "Measure inventory efficiency and identify capital utilization opportunities",
      stockTurnoverValue: "10-15% improvement in cash flow",
      reorderAnalysisName: "Reorder Point Analysis",
      reorderAnalysisDescription:
        "Optimize reorder levels to prevent stockouts while minimizing excess inventory",
      reorderAnalysisValue: "30-50% reduction in stockouts",
      warehouseUtilizationName: "Warehouse Space Utilization",
      warehouseUtilizationDescription:
        "Optimize warehouse layout, capacity planning, and picking efficiency",
      warehouseUtilizationValue: "15-20% improvement in picking efficiency",
      stockVarianceName: "Stock Variance Report (Cycle Count)",
      stockVarianceDescription:
        "Track accuracy between system and physical stock, identify shrinkage",
      stockVarianceValue: "95%+ inventory accuracy",
      batchTraceabilityName: "Batch/Serial Traceability",
      batchTraceabilityDescription:
        "Full lineage tracking for recalls, quality control, and compliance",
      batchTraceabilityValue: "Critical for quality control and regulatory compliance",
      itemLocationBatchName: "Item Location (Location + Batch)",
      itemLocationBatchDescription:
        "Exact stock balances by warehouse location and batch, including location batch SKU",
      itemLocationBatchValue: "Operational visibility for picking, putaway, and batch control",
      financialName: "Financial & Profitability",
      financialDescription: "Complete financial statements and profitability analysis",
      plStatementName: "Profit & Loss Statement",
      plStatementDescription: "Standard financial performance report showing profitability",
      plStatementValue: "Core financial reporting requirement",
      balanceSheetName: "Balance Sheet",
      balanceSheetDescription:
        "Financial position snapshot showing assets, liabilities, and equity",
      balanceSheetValue: "Financial health assessment",
      cashFlowName: "Cash Flow Statement",
      cashFlowDescription: "Track cash movements and liquidity management",
      cashFlowValue: "Liquidity management and funding planning",
      customerLedgerName: "Customer Ledger",
      customerLedgerDescription:
        "Customer account statement with invoices, payments, POS activity, and running balance",
      customerLedgerValue: "Accurate customer balance and collection visibility",
      arAgingName: "Accounts Receivable Aging",
      arAgingDescription: "Track customer payment performance and manage collections",
      arAgingValue: "20-30% reduction in DSO",
      apAgingName: "Accounts Payable Aging",
      apAgingDescription: "Manage supplier payment obligations and optimize payment timing",
      apAgingValue: "5-10% improvement in working capital",
      salesProfitabilityName: "Sales Profitability Report",
      salesProfitabilityDescription:
        "True profit analysis by invoice, customer, item, and employee",
      salesProfitabilityValue: "15-25% improvement in overall margin",
      cogsAnalysisName: "COGS Analysis Report",
      cogsAnalysisDescription: "Detailed cost of goods sold breakdown and variance analysis",
      cogsAnalysisValue: "Better cost control and pricing decisions",
      purchasingName: "Purchasing & Suppliers",
      purchasingDescription: "Supplier performance tracking and procurement optimization",
      supplierScorecardName: "Supplier Performance Scorecard",
      supplierScorecardDescription:
        "Evaluate supplier reliability and performance for better sourcing",
      supplierScorecardValue: "10-20% improvement in supplier reliability",
      poVarianceName: "PO vs Receipt Variance",
      poVarianceDescription: "Track order fulfillment accuracy and pricing compliance",
      poVarianceValue: "Better supplier accountability",
      supplierSpendName: "Supplier Spend Analysis",
      supplierSpendDescription:
        "Understand purchasing patterns and optimize supplier relationships",
      supplierSpendValue: "5-15% reduction in procurement costs",
      priceVarianceName: "Purchase Price Variance",
      priceVarianceDescription: "Monitor cost changes and control procurement budget",
      priceVarianceValue: "Cost control and budgeting",
      shipmentsReportName: "Shipments Report",
      shipmentsReportDescription:
        "Track inbound shipments by incoming, in transit, and arrived status within purchasing",
      shipmentsReportValue: "Real-time visibility across supplier deliveries",
      operationsName: "Operations & Logistics",
      operationsDescription: "Operational efficiency and delivery performance metrics",
      deliveryPerformanceName: "Delivery Performance",
      deliveryPerformanceDescription: "Monitor logistics efficiency and delivery reliability",
      deliveryPerformanceValue: "20-35% improvement in delivery performance",
      pickingEfficiencyName: "Picking Efficiency Report",
      pickingEfficiencyDescription: "Measure warehouse picking productivity and accuracy",
      pickingEfficiencyValue: "25-40% improvement in picking productivity",
      stockTransferName: "Stock Transfer Analysis",
      stockTransferDescription: "Understand inter-warehouse movements and optimize stocking levels",
      stockTransferValue: "20-40% reduction in inter-warehouse transfers",
      transformationEfficiencyName: "Transformation Efficiency",
      transformationEfficiencyDescription:
        "Monitor manufacturing/processing operations and optimize yields",
      transformationEfficiencyValue: "10-25% improvement in yield",
      rtsAnalysisName: "Return to Supplier Analysis",
      rtsAnalysisDescription: "Track quality issues and manage supplier accountability",
      rtsAnalysisValue: "Improve supplier quality",
      executiveName: "Executive Dashboards",
      executiveDescription: "High-level business overview and strategic insights",
      executiveSummaryName: "Executive Summary Dashboard",
      executiveSummaryDescription: "One-page business overview for executive decision-making",
      executiveSummaryValue: "Quick executive decision-making",
      periodComparisonName: "Period-over-Period Comparison",
      periodComparisonDescription: "Track business growth and identify trends",
      periodComparisonValue: "Understand business trajectory",
      budgetActualName: "Budget vs Actual Report",
      budgetActualDescription: "Financial planning and control through budget tracking",
      budgetActualValue: "Financial discipline and control",
      auditName: "Audit & Compliance",
      auditDescription: "System activity tracking and compliance reporting",
      auditTrailName: "Audit Trail Report",
      auditTrailDescription: "Track all system changes for security, compliance, and investigation",
      auditTrailValue: "Security monitoring and compliance",
      documentStatusName: "Document Status Tracking",
      documentStatusDescription: "Monitor document workflow compliance and identify bottlenecks",
      documentStatusValue: "Process efficiency improvement",
      userActivityName: "User Activity Report",
      userActivityDescription: "Monitor system usage for license optimization and security",
      userActivityValue: "License optimization and security",
      predictiveName: "Predictive Analytics",
      predictiveDescription: "Forecasting and scenario planning for strategic decisions",
      demandForecastName: "Demand Forecasting Report",
      demandForecastDescription: "Predict future sales for proactive inventory planning",
      demandForecastValue: "20-30% inventory optimization",
      whatIfName: "What-If Analysis Tools",
      whatIfDescription: "Scenario planning and strategic decision support",
      whatIfValue: "Strategic decision-making",
    },
    stockReportsPage: {
      title: "Stock Reports",
      subtitle: "Comprehensive inventory reports for movement and valuation analysis",
      movementTab: "Stock Movement",
      valuationTab: "Stock Valuation",
      filters: "Filters",
      startDate: "Start Date",
      endDate: "End Date",
      groupBy: "Group By",
      warehouse: "Warehouse",
      item: "Item",
      itemSearch: "Item Search",
      category: "Category",
      allWarehouses: "All Warehouses",
      allCategories: "All Categories",
      searchPlaceholder: "Search item code, item name, SKU, or batch...",
      byItem: "By Item",
      byWarehouse: "By Warehouse",
      byItemWarehouse: "By Item & Warehouse",
      byCategory: "By Category",
      totalIn: "Total IN",
      totalOut: "Total OUT",
      netMovement: "Net Movement",
      transactions: "Transactions",
      periodComparison: "Period Comparison",
      movementDetails: "Movement Details",
      noMovements: "No movements found for the selected period",
      inQty: "IN Qty",
      outQty: "OUT Qty",
      net: "Net",
      inValue: "IN Value",
      outValue: "OUT Value",
      netValue: "Net Value",
      totalStockValue: "Total Stock Value",
      currentValuation: "Current valuation",
      totalQtyOnHand: "Total Qty On Hand",
      activeLines: "Active inventory lines",
      avgUnitCost: "Avg Unit Cost",
      weightedAverage: "Weighted average",
      totalGroups: "Total Groups",
      groupedView: "Grouped view count",
      valuationDetails: "Valuation Details",
      noValuation: "No valuation data found for the selected filters",
      qtyOnHand: "Qty On Hand",
      unitCost: "Unit Cost",
      totalValue: "Total Value",
      lines: "lines",
      items: "items",
      warehouses: "warehouses",
      loadError: "Failed to load stock report data.",
    },
    inventoryReportPage: {
      title: "Inventory Report",
      subtitle:
        "Warehouse stock balances by item, category, status, and warehouse within the current business unit.",
      filters: "Filters",
      warehouse: "Warehouse",
      selectWarehouse: "Select warehouse",
      category: "Category",
      stockStatus: "Stock Status",
      allWarehouses: "All Warehouses",
      allCategories: "All Categories",
      allStatuses: "All Statuses",
      rowsPerPage: "Rows / Page",
      sortBy: "Sort By",
      sortOrder: "Sort Order",
      ascending: "Ascending",
      descending: "Descending",
      inventoryRows: "Inventory Rows",
      inventoryRowsDescription: "Matching item-warehouse balances.",
      qtyOnHand: "Qty On Hand",
      qtyReserved: "Allocated",
      qtyAvailable: "Available",
      availableDescription: "Available quantity on the current page.",
      currentPageScope: "Current page total.",
      stockValue: "Stock Value",
      inventoryDetails: "Inventory Details",
      item: "Item",
      uom: "UOM",
      status: "Status",
      unitCost: "Unit Cost",
      updatedAt: "Updated At",
      on_hand: "On Hand",
      available: "Available",
      allocated: "Allocated",
      zero: "Zero Stock",
      onHandStatus: "On Hand",
      availableStatus: "Available",
      allocatedStatus: "Allocated",
      zeroStatus: "Zero Stock",
      noRows: "No inventory balances found for the selected filters.",
      pageOfTotal: "Page {page} of {totalPages} • {total} total rows",
      previous: "Previous",
      next: "Next",
      noValue: "--",
      unknown: "Unknown",
      reset: "Reset",
      loadError: "Failed to load inventory report.",
      exportPdf: "Export PDF",
      exportingPdf: "Exporting PDF...",
      generatedAt: "Generated At",
    },
    stockAgingReportPage: {
      title: "Stock Aging Report",
      subtitle:
        "Identify aging stock by exact warehouse location and batch within the current business unit.",
      filters: "Filters",
      warehouse: "Warehouse",
      item: "Item",
      category: "Category",
      allWarehouses: "All Warehouses",
      allItems: "All Items",
      allCategories: "All Categories",
      exportPdf: "Export PDF",
      exportingPdf: "Exporting PDF...",
      generatedAt: "Generated At",
      ageBucket: "Age Bucket",
      allAges: "All Ages",
      bucket90Plus: "90+ Days",
      rowsPerPage: "Rows / Page",
      ageDays: "Age",
      qtyOnHand: "Qty On Hand",
      qtyReserved: "Qty Reserved",
      qtyAvailable: "Qty Available",
      receivedAt: "Received At",
      updatedAt: "Updated At",
      agingRows: "Aging Rows",
      stockValue: "Stock Value",
      locationSku: "Location SKU",
      oldestStock: "Oldest Stock",
      agingRowsDescription: "Grouped location-batch aging rows.",
      qtyOnHandDescription: "Current on-hand quantity in scope.",
      stockValueDescription: "Estimated value at current item cost.",
      locationsAndBatches: "{locations} locations • {batches} batches",
      availableQtyCaption: "{qty} available qty",
      aged90PlusCaption: "{count} rows • {qty} qty over 90 days",
      daysValue: "{value} days",
      agingDetails: "Aging Details",
      bucket0to30: "0-30",
      bucket31to60: "31-60",
      bucket61to90: "61-90",
      bucket91to180: "91-180",
      bucket181Plus: "181+",
      totalQty: "Total Qty",
      totalValue: "Total Value",
      avgAgeDays: "Avg Age",
      oldestAgeDays: "Oldest",
      warehouseLocation: "Warehouse / Location",
      batch: "Batch",
      noRows: "No stock aging data found for the selected filters.",
      pageOfTotal: "Page {page} of {totalPages} • {total} total rows",
      previous: "Previous",
      next: "Next",
      noValue: "--",
      unknown: "Unknown",
      reset: "Reset",
      loadError: "Failed to load stock aging report. Please try again.",
      reportTooLarge:
        "This report exceeds 5,000 source rows. Narrow the item or category, or switch business unit, then try again. Age filters do not reduce this limit.",
      warehousesCaption: "{count} warehouses covered",
      rowsCaption: "{count} grouped rows",
      agingBasedOnReceiptDate: "Aging is based on batch receipt date.",
      currentBusinessUnitScope: "Scoped to the current business unit.",
      locationBatchGranularity: "Each row represents one location-batch stock balance.",
      groupBy: "Group By",
      batchSubtotal: "Batch Subtotal",
      oldestAgeValue: "Oldest: {value} days",
      stockRowsCount: "{count} stock rows",
      ageDuration:
        "{years, plural, =0 {} other {# y }}{months, plural, =0 {} other {# m }}{days, plural, =0 {} other {# d}}",
      ageZero: "0 d",
      itemSubtotal: "Item Subtotal",
      oldestStockForItem: "Oldest in item: {value} days",
      batchesCount: "{count} batches",
    },
    shipmentsReportPage: {
      title: "Shipments Report",
      subtitle:
        "Track inbound purchasing shipments by supplier, container, and stage within the current business unit.",
      exportPdf: "Export PDF",
      exportingPdf: "Exporting PDF...",
      generatedAt: "Generated At",
      filters: "Filters",
      search: "Search",
      searchPlaceholder:
        "Search load list, supplier reference, container, seal, batch, or liner...",
      supplier: "Supplier",
      shipmentStage: "Status",
      allSuppliers: "All Suppliers",
      allStages: "All Stages",
      incoming: "Loading",
      inTransit: "In Transit",
      arrived: "Arrived",
      rowsPerPage: "Rows / Page",
      reset: "Reset",
      totalShipments: "Total Shipments",
      totalShipmentsDescription: "Matching load lists in the current scope.",
      containers: "Containers",
      containersDescription: "Shipments on this page with a recorded container.",
      totalQuantity: "Total Quantity",
      totalQuantityDescription: "Current page shipment quantity.",
      totalValue: "Total Value",
      totalValueDescription: "Current page shipment value.",
      shipments: "Shipments",
      loadList: "Load List",
      containerSeal: "Container / Seal",
      eta: "ETA",
      actualArrival: "Actual Arrival",
      quantity: "Quantity",
      value: "Value",
      pageOfTotal: "Page {page} of {totalPages} • {total} total shipments",
      previous: "Previous",
      next: "Next",
      noRows: "No shipments found for the selected filters.",
      noValue: "--",
      loadError: "Failed to load shipments report.",
    },
    deliveryPerformanceReportPage: {
      title: "Delivery Performance",
      subtitle:
        "Monitor logistics efficiency, delivery timeliness, transit duration, and receiving reliability.",
      startDate: "Start Date",
      endDate: "End Date",
      period: "Dispatch Period",
      search: "Search",
      searchPlaceholder: "Search delivery note, route, warehouse, driver, or plate...",
      direction: "Direction",
      allDirections: "All Directions",
      outbound: "Outbound",
      inbound: "Inbound",
      internal: "Internal",
      performanceStatus: "Performance",
      allStatuses: "All Performance",
      onTime: "On Time",
      late: "Late",
      inTransit: "In Transit",
      discrepancy: "Discrepancy",
      totalDeliveries: "Total Deliveries",
      onTimeRate: "On-Time Rate",
      averageTransit: "Average Transit",
      perfectDeliveryRate: "Perfect Delivery Rate",
      deliveryNote: "Delivery Note",
      route: "Route",
      dispatched: "Dispatched",
      required: "Required",
      received: "Received",
      performance: "Performance",
      transit: "Transit",
      quantity: "Quantity",
      variance: "Variance",
      dispatchedQuantity: "Sent",
      receivedQuantity: "Received",
      hours: "hrs",
      notAvailable: "--",
      deliveryCount: "Showing {shown} of {total} deliveries",
      noDeliveries: "No deliveries found for the selected filters.",
      invalidDateRange: "Select a valid date range of up to 366 days.",
      failedToGenerate: "Failed to generate the delivery performance report.",
    },
    productMovementReportsPage: {
      fastTitle: "Fast Moving Products",
      fastSubtitle:
        "Products ranked by sold quantity, sales velocity, and revenue within the selected period.",
      slowTitle: "Slow Moving Products",
      slowSubtitle: "Stocked products ranked by low or zero movement within the selected period.",
      startDate: "Start Date",
      endDate: "End Date",
      period: "Period",
      category: "Category",
      allCategories: "All Categories",
      rank: "Rank",
      item: "Item",
      soldQty: "Sold Qty",
      revenue: "Revenue",
      velocity: "Avg / Day",
      stock: "Stock",
      stockValue: "Stock Value",
      stockValueAtRisk: "Stock Value at Risk",
      daysCover: "Cover",
      lastSold: "Last Sold",
      totalProducts: "Products",
      totalQtySold: "Total Sold",
      totalRevenue: "Total Revenue",
      averageVelocity: "Avg Velocity",
      pageOfTotal: "Page {page} of {totalPages} • {total} products",
      noValue: "--",
    },
    salesAnalyticsPage: {
      title: "Sales Analytics",
      subtitle:
        "Comprehensive insights into sales performance across agents, locations, and time periods",
      overviewTab: "Overview",
      byTimeTab: "By Time",
      byEmployeeTab: "By Employee",
      byLocationTab: "By Location",
    },
    analyticsFilters: {
      dateRange: "Date Range",
      salesAgent: "Sales Agent",
      allAgents: "All agents",
      city: "City",
      allCities: "All cities",
      region: "Region",
      allRegions: "All regions",
      resetFilters: "Reset Filters",
    },
    analyticsDateRangePicker: {
      today: "Today",
      yesterday: "Yesterday",
      last7Days: "Last 7 days",
      last30Days: "Last 30 days",
      thisMonth: "This month",
      lastMonth: "Last month",
      thisYear: "This year",
      pickDateRange: "Pick a date range",
      presets: "Presets",
    },
    analyticsOverviewTab: {
      totalSales: "Total Sales",
      transactions: "{count} transactions",
      totalCommissions: "Total Commissions",
      earnedByAllAgents: "Earned by all agents",
      activeAgents: "Active Agents",
      salesAgentsWithActivity: "Sales agents with activity",
      averageOrderValue: "Average Order Value",
      perTransaction: "Per transaction",
      vsPreviousPeriod: "vs previous period",
      salesTrend: "Sales Trend",
      dailySalesPerformance: "Daily sales performance",
      noSalesData: "No sales data available",
      sales: "Sales",
      commission: "Commission",
      topSalesAgents: "Top 5 Sales Agents",
      byTotalSales: "By total sales",
      noEmployeeData: "No employee data available",
      topLocations: "Top 5 Locations",
      byTotalSalesLocations: "By total sales",
      noLocationData: "No location data available",
    },
    analyticsByTimeTab: {
      salesTrendOverTime: "Sales Trend Over Time",
      salesAndCommissionsByDate: "Sales and commissions by date",
      noSalesData: "No sales data available",
      sales: "Sales",
      commissions: "Commissions",
      transactions: "Transactions",
      salesOverTime: "Sales Over Time",
      dailySalesBreakdown: "Daily sales breakdown",
      date: "Date",
      averageOrderValue: "Avg Order Value",
      showingEntries: "Showing {from} to {to} of {total} entries",
      previous: "Previous",
      next: "Next",
      pageOf: "Page {page} of {total}",
    },
    analyticsByEmployeeTab: {
      topEmployeesBySales: "Top 10 Employees by Sales",
      salesCommissionComparison: "Sales and commission comparison",
      noEmployeeData: "No employee data available",
      sales: "Sales",
      commission: "Commission",
      commissionDistribution: "Commission Distribution",
      topEarnersByCommission: "Top 5 earners by commission",
      noCommissionData: "No commission data available",
      employeePerformanceLeaderboard: "Employee Performance Leaderboard",
      rankedByTotalSales: "Ranked by total sales",
      rank: "Rank",
      employee: "Employee",
      code: "Code",
      territory: "Territory",
      totalSales: "Total Sales",
      transactions: "Transactions",
      avgOrder: "Avg Order",
      rate: "Rate",
      noTerritory: "No territory",
      showingEntries: "Showing {from} to {to} of {total} entries",
      previous: "Previous",
      next: "Next",
      pageOf: "Page {page} of {total}",
    },
    analyticsByLocationTab: {
      topCitiesBySales: "Top 10 Cities by Sales",
      salesPerformanceByCity: "Sales performance by city",
      noLocationData: "No location data available",
      sales: "Sales",
      regionalDistribution: "Regional Distribution",
      salesByRegion: "Sales by region",
      noRegionalData: "No regional data available",
      salesByLocation: "Sales by Location",
      performanceBreakdown: "Performance breakdown by city and region",
      city: "City",
      region: "Region",
      totalSales: "Total Sales",
      transactions: "Transactions",
      avgOrderValue: "Avg Order Value",
      uniqueCustomers: "Unique Customers",
      topEmployee: "Top Employee",
      showingEntries: "Showing {from} to {to} of {total} entries",
      previous: "Previous",
      next: "Next",
      pageOf: "Page {page} of {total}",
    },
    commissionReportsPage: {
      title: "Commission Reports",
      subtitle: "Track and analyze employee commissions and earnings",
      summaryTab: "Summary",
      detailsTab: "Details",
      byPeriodTab: "By Period",
    },
    customerLedgerReportsPage: {
      title: "Customer Ledger Report",
      subtitle: "Review customer account activity, payments, POS sales, and running balances",
      filtersTitle: "Report Filters",
      filtersDescription: "Select a customer and refine the ledger period or source type.",
      customerPlaceholder: "Select customer",
      customerSearchPlaceholder: "Search customers...",
      customerEmpty: "No customers found",
      customerLoading: "Loading customers...",
      customer: "Customer",
      startDate: "Start Date",
      endDate: "End Date",
      period: "Period",
      pageOfTotal: "Page {page} of {totalPages} • {total} rows",
      selected: "Selected",
      sourcePlaceholder: "Source",
      allSources: "All Sources",
      invoices: "Invoices",
      payments: "Payments",
      pos: "POS",
      noCustomerSelected: "No customer selected",
      openingBalance: "Opening Balance",
      periodDebits: "Period Debits",
      periodCredits: "Period Credits",
      closingBalance: "Closing Balance",
      chargesCaption: "Invoices and paid POS sales",
      creditsCaption: "Payments and POS settlement",
      activeInvoicesCaption: "{count} active invoices",
      ledgerTitle: "Ledger Entries",
      ledgerSearchPlaceholder: "Search document, method, or reference...",
      selectCustomerTitle: "Select a customer to generate the ledger",
      selectCustomerDescription:
        "The report loads only the selected customer's ledger entries with server-side filters.",
      loadErrorTitle: "Unable to load customer ledger",
      loadErrorDescription: "Please refresh and try again.",
      emptyTitle: "No ledger activity found",
      emptyDescription: "Try adjusting the customer, date, source, or search filters.",
      date: "Date",
      source: "Source",
      document: "Document",
      description: "Description",
      debit: "Debit",
      credit: "Credit",
      balance: "Balance",
      referencePrefix: "Ref",
      refreshing: "Refreshing ledger...",
    },
    accountsReceivableAgingReportPage: {
      title: "Accounts Receivable Aging",
      subtitle: "Open customer invoice balances grouped by aging bucket as of a selected date",
      asOfDate: "As Of Date",
      customer: "Customer",
      allCustomers: "All Customers",
      customerSearchPlaceholder: "Search customers...",
      customerEmpty: "No customers found",
      customerLoading: "Loading customers...",
      clear: "Clear",
      bucket: "Aging Bucket",
      allBuckets: "All Buckets",
      current: "Current",
      days1To30: "1-30",
      days31To60: "31-60",
      days61To90: "61-90",
      days90Plus: "90+",
      search: "Search",
      searchPlaceholder: "Search invoice, customer code, or customer name...",
      customers: "Customers",
      invoices: "Invoices",
      totalBalance: "Total AR",
      invoiceDate: "Invoice Date",
      dueDate: "Due Date",
      daysOverdue: "Days",
      balance: "Balance",
      pageOfTotal: "Page {page} of {totalPages} • {total} invoices",
    },
    commissionSummary: {
      totalCommission: "Total Commission",
      fromTransactions: "From {count} transactions",
      totalSales: "Total Sales",
      totalSalesVolume: "Total sales volume",
      paidCommission: "Paid Commission",
      fromPaidInvoices: "From paid invoices",
      pendingCommission: "Pending Commission",
      fromUnpaidInvoices: "From unpaid invoices",
      activeEmployees: "Active Employees",
      employeesWithCommissions: "Employees with commissions",
      effectiveRate: "Effective Rate",
      averageCommissionRate: "Average commission rate",
      commissionInsights: "Commission Insights",
      keyPerformanceIndicators: "Key performance indicators",
      averageCommissionPerTransaction: "Average Commission per Transaction",
      commissionPayoutRate: "Commission Payout Rate",
      averageSalesPerTransaction: "Average Sales per Transaction",
    },
    commissionDetails: {
      paid: "Paid",
      partiallyPaid: "Partially Paid",
      sent: "Sent",
      overdue: "Overdue",
      title: "Commission Details",
      subtitle: "Detailed breakdown of all commission records",
      noRecords: "No commission records found for the selected period",
      invoice: "Invoice",
      date: "Date",
      employee: "Employee",
      invoiceAmount: "Invoice Amount",
      rate: "Rate",
      splitPct: "Split %",
      commission: "Commission",
      status: "Status",
    },
    commissionByPeriod: {
      title: "Commission by Period",
      subtitle: "Trend analysis and period comparisons (Coming soon)",
      description: "Period analysis feature will be available soon",
    },
    pickingEfficiencyReportPage: {
      title: "Picking Efficiency Report",
      subtitle:
        "Measure warehouse picking productivity and short-pick-based accuracy across pick lists.",
      filters: "Filters",
      startDate: "Start Date",
      endDate: "End Date",
      warehouse: "Warehouse",
      picker: "Picker",
      primaryTable: "Primary Table",
      allWarehouses: "All Warehouses",
      allPickers: "All Pickers",
      byPicker: "By Picker",
      byWarehouse: "By Warehouse",
      loadError: "Failed to load picking efficiency report.",
      pickLinesPerHour: "Pick Lines / Hour",
      linesInActiveHours: "{lines} lines in {hours} active hours",
      pickAccuracy: "Pick Accuracy",
      shortPickProxy: "Short-pick proxy (line-based)",
      avgPickTime: "Avg Pick Time",
      completedPickLists: "{count} completed pick lists",
      shortPickRate: "Short Pick Rate",
      shortLines: "{count} short lines",
      quantityFillRate: "Quantity Fill Rate",
      quantityFillRateDesc: "{picked} / {allocated} qty",
      pickers: "Pickers",
      observedInPeriod: "Observed in selected period",
      warehouses: "Warehouses",
      fulfillingWarehouses: "Fulfilling warehouses",
      shortQty: "Short Qty",
      totalQuantityShortPicked: "Total quantity short-picked",
      pickerPerformance: "Picker Performance",
      warehousePerformance: "Warehouse Picking Performance",
      pickerLabel: "Picker",
      warehouseLabel: "Warehouse",
      pickListsLabel: "Pick Lists",
      lines: "Lines",
      linesPerHour: "Lines/Hr",
      accuracy: "Accuracy",
      shortRate: "Short Rate",
      avgTime: "Avg Time",
      utilization: "Utilization",
      noDataForFilters: "No data for selected filters.",
      pickLists: "{count} pick lists",
      unknown: "Unknown",
      shortPickReasons: "Short Pick Reasons",
      noShortReasons: "No short-pick reasons recorded.",
      dailyTrend: "Daily Trend",
      date: "Date",
      noDailyData: "No daily data in selected period.",
      topPickers: "Top Pickers",
      noPickerData: "No picker data.",
      hoursShort: "h",
      minutesShort: "m",
      linesPerHourShort: "lph",
    },
    transformationEfficiencyReportPage: {
      title: "Transformation Efficiency",
      subtitle: "Monitor transformation throughput, yield, waste, cycle time, and cost variance.",
      filters: "Filters",
      startDate: "Start Date",
      endDate: "End Date",
      warehouse: "Warehouse",
      template: "Template",
      status: "Status",
      primaryTable: "Primary Table",
      allWarehouses: "All Warehouses",
      allTemplates: "All Templates",
      completed: "Completed",
      preparing: "Preparing",
      draft: "Draft",
      cancelled: "Cancelled",
      all: "All",
      byTemplate: "By Template",
      byWarehouse: "By Warehouse",
      loadError: "Failed to load transformation efficiency report.",
      orders: "Orders",
      completionRate: "{value} completion rate",
      yield: "Yield",
      outputQty: "Output {value}",
      wasteRate: "Waste Rate",
      wasteQty: "Waste {value}",
      avgCycleTime: "Avg Cycle Time",
      executionToCompletion: "Execution to completion",
      planAdherence: "Plan Adherence",
      actualVsPlanned: "Actual {actual} vs planned {planned}",
      costVariance: "Cost Variance",
      inputOutputCost: "Input {input} / Output {output}",
      templates: "Templates",
      inSelectedPeriod: "In selected period",
      warehouses: "Warehouses",
      participatingWarehouses: "Participating warehouses",
      templatePerformance: "Template Performance",
      warehousePerformance: "Warehouse Performance",
      templateLabel: "Template",
      warehouseLabel: "Warehouse",
      waste: "Waste",
      plan: "Plan",
      avgCycle: "Avg Cycle",
      variance: "Variance",
      noDataForFilters: "No data for selected filters.",
      completedSuffix: "{value} completed",
      unknown: "Unknown",
      wasteReasons: "Waste Reasons",
      noWasteReasons: "No waste reasons recorded.",
      dailyTrend: "Daily Trend",
      date: "Date",
      completion: "Completion",
      noDailyData: "No daily data in selected period.",
      hoursShort: "h",
      minutesShort: "m",
    },
    itemLocationBatchReportPage: {
      subtotal: "Subtotal",
      groupBy: "Group By",
      includeEmptyBatches: "Include Empty Batches",
      tooLarge:
        "Report exceeds 10,000 rows. Choose a warehouse, specific locations, or an item and try again.",
      incomplete: "Report data changed or could not be loaded completely. Please preview again.",
      cancelPreview: "Cancel Preview",
      previewTimeout:
        "PDF generation took too long. Choose a warehouse, specific locations, or an item and try again.",
      title: "Item Location (Location + Batch) Report",
      subtitle:
        "View stock balances at exact warehouse location and batch level, including location batch SKU.",
      warehouse: "Warehouse",
      item: "Item",
      location: "Location",
      locations: "Locations",
      itemsSelected: "{count, plural, one {# item selected} other {# items selected}}",
      clearItems: "Clear selection",
      itemSelectionLimit: "You can select up to {count} items.",
      retryItemOptions: "Retry",
      allLocations: "All Locations",
      locationsSelected: "{count, plural, one {# location selected} other {# locations selected}}",
      clearLocations: "Clear selection",
      locationSelectionLimit: "You can select up to {count} locations.",
      locationOptionsLoadError: "Could not load locations.",
      retryLocationOptions: "Retry",
      loadError: "Failed to load item location batch report.",
      reserved: "Reserved",
      available: "Available",
      noRows: "No rows found for selected filters.",
      warehouseLocation: "Warehouse / Location",
      batch: "Batch",
      locationSku: "Location SKU",
      onHand: "On Hand",
      noValue: "--",
    },
    loadListsPage: {
      title: "Load Lists",
      subtitle: "Manage supplier shipments and deliveries",
      createAction: "Create Load List",
      searchPlaceholder: "Search by LL number, container, seal, batch...",
      statusFilterLabel: "Filter by Status",
      statusHeading: "Status",
      openStatusGroup: "Open",
      closedStatusGroup: "Closed",
      summaryLabel: "Load List Summary",
      loadListCount: "{count, plural, one {# Load List} other {# Load Lists}}",
      openLoadListCount: "{count} Open",
      lateLoadListCount: "{count} Past ETA",
      listLabel: "Load Lists",
      searchLabel: "Search Load Lists",
      noMatchingTitle: "No load lists match these filters",
      noMatchingDescription: "Pick another status or change the search and filters.",
      allSuppliers: "All Suppliers",
      draft: "Draft",
      confirmed: "Confirmed",
      inTransit: "In Transit",
      arrived: "Arrived",
      receiving: "Receiving",
      pendingApproval: "Pending Approval",
      received: "Received",
      cancelled: "Cancelled",
      llNumber: "LL Number",
      supplier: "Supplier",
      clearDestinationBusinessUnit: "Clear destination business unit",
      containerSeal: "Container / Seal",
      totalAmount: "Total Amount",
      actions: "Actions",
      supplierPrefix: "Supplier: {value}",
      loadError: "Error loading load lists. Please try again.",
      emptyTitle: "No load lists found",
      emptyDescription: "Create your first load list to get started.",
      noValue: "-",
      view: "View",
      edit: "Edit",
      confirm: "Confirm",
      confirmTitle: "Confirm Load List",
      confirmDescription:
        "Are you sure you want to confirm {code}? Once confirmed, items cannot be modified.",
      confirming: "Confirming...",
      confirmSuccess: "Load List confirmed successfully",
      confirmError: "Failed to confirm load list",
      delete: "Delete",
      deleteTitle: "Delete Load List",
      deleteDescription:
        "Are you sure you want to delete {code}? This action cannot be undone. The load list will be permanently removed from the system.",
      cancel: "Cancel",
      cancelTitle: "Cancel Load List",
      cancelDescription: "Are you sure you want to cancel {code}? This action cannot be undone.",
      cancelBack: "No, go back",
      cancelling: "Cancelling...",
      confirmCancel: "Yes, cancel",
      cancelSuccess: "Load List cancelled successfully",
      cancelError: "Failed to cancel load list",
      deleting: "Deleting...",
      deleteSuccess: "Load List deleted successfully",
      displayModeLabel: "Display As",
      scheduleView: "Schedule",
      tableView: "Table",
      allStatuses: "All Statuses",
      searchSupplier: "Search suppliers...",
      noSuppliersFound: "No suppliers found",
      loadingSuppliers: "Loading suppliers...",
      clearSupplier: "Clear supplier",
      retry: "Retry",
      arrival: "Arrival",
      pastEtaGroup: "Past ETA",
      pastEtaGroupHint: "In transit with an ETA before {date}",
      unscheduledGroup: "Not Scheduled",
      unscheduledGroupHint: "Open load lists without an ETA",
      upcomingGroup: "Upcoming",
      upcomingGroupHint: "Expected on or after {date}",
      arrivedGroup: "Arrived",
      arrivedGroupHint: "Most recent arrival first",
      showMore: "Show More",
      groupShownCount: "Showing {shown} of {total}",
      noEta: "No ETA",
      etaDate: "ETA {date}",
      expected: "Expected",
      arrivedOnEta: "On ETA",
      arrivedEarly: "{count, plural, one {# Day Early} other {# Days Early}}",
      arrivedLate: "{count, plural, one {# Day Late} other {# Days Late}}",
      noEtaRecorded: "No ETA Recorded",
      pastEtaDays: "{count, plural, one {# Day Past ETA} other {# Days Past ETA}}",
      createdOn: "Created {date}",
      batchValue: "Batch {value}",
      supplierDestination: "{code} · To {destination}",
      noContainer: "No Container",
      moreActionsFor: "More actions for {code}",
      deleteError: "Failed to delete load list",
    },
    loadListPage: {
      createTitle: "New Load List",
      createDescription:
        "Record what the supplier loaded so the destination can receive it. The LL number is assigned when you save.",
      editTitle: "Edit {code}",
      editDescription: "Changes apply when you save.",
      viewDescription: "{supplier} to {destination}",
      loading: "Loading load list...",
      loadError: "Failed to load load list.",
      notFound: "Load list not found.",
      notEditable:
        "This load list can't be edited. Only draft or confirmed load lists from your business unit can be changed.",
      viewLoadList: "View Load List",
      backToLoadLists: "Back to Load Lists",
      statusDraft: "Draft",
      statusConfirmed: "Confirmed",
      statusInTransit: "In Transit",
      statusArrived: "Arrived",
      statusReceiving: "Receiving",
      statusPendingApproval: "Pending Approval",
      statusReceived: "Received",
      statusCancelled: "Cancelled",
      shipmentTitle: "Shipment",
      shipmentDescription: "Who is sending it, where it goes, and the supplier's own reference.",
      containerTitle: "Container",
      containerDescription: "Optional. Copy these from the shipping documents.",
      transitTitle: "Transit",
      notesTitle: "Notes",
      notesDescription: "Anything the team should know about this load.",
      itemsTitle: "Items",
      supplier: "Supplier",
      selectSupplier: "Select supplier",
      searchSupplier: "Search suppliers",
      noSupplierFound: "No supplier found.",
      loadingSuppliers: "Loading suppliers...",
      destinationBusinessUnit: "Destination Warehouse",
      destinationLockedHint: "Set when the load list was created",
      sourceBusinessUnit: "Source Business Unit",
      supplierLlNumber: "Supplier LL Number",
      supplierLlNumberPlaceholder: "As printed on the supplier's load list",
      loadDate: "Load Date",
      containerNumber: "Container Number",
      sealNumber: "Seal Number",
      batchNumber: "Batch Number",
      batchNumberPlaceholder: "Supplier batch or lot",
      linerName: "Liner",
      linerNamePlaceholder: "Shipping line",
      estimatedArrival: "Estimated Arrival",
      actualArrival: "Actual Arrival",
      notArrivedYet: "Not arrived yet",
      notProvided: "Not provided",
      notesPlaceholder: "Handling instructions, partial shipments, missing documents...",
      total: "Total",
      noItemsTitle: "No Items Yet",
      noItemsDescription: "Add at least one item using the New Item row above.",
      noItemsViewDescription: "This load list has no items.",
      itemLinked: "Linked",
      mixedCurrencyNotAllowed:
        "Load lists cannot mix currencies. Create separate load lists per currency.",
      lineItemsRequired: "Add at least one item before saving.",
      summaryTitle: "Summary",
      summaryStatus: "Status",
      summarySupplier: "Supplier",
      summaryDeliverTo: "Deliver To",
      summaryLoaded: "Loaded",
      summaryArrives: "Arrives",
      summaryContainer: "Container",
      summaryItems: "Items",
      unsavedChanges: "Unsaved Changes",
      createAction: "Create Load List",
      saveChanges: "Save Changes",
      saving: "Saving...",
      cancel: "Cancel",
      discardChanges: "Discard Changes",
      createNote: "Saves as a draft.",
      pendingEntryNote: "The item in New Item isn't added yet and won't be saved.",
      createdBy: "Created by {name} · {date}",
      receivedBy: "Received by {name} · {date}",
      approvedBy: "Approved by {name} · {date}",
      createSuccess: "Load list created",
      updateSuccess: "Load list updated",
      saveError: "Failed to save load list",
      noValue: "--",
      edit: "Edit",
      confirm: "Confirm",
      linkStockRequisitions: "Link Stock Requisitions",
      markInTransit: "Mark In Transit",
      markInTransitHint: "You'll enter the liner and estimated arrival.",
      markArrived: "Mark Arrived",
      markArrivedHint: "Mark arrived once the shipment reaches {destination}.",
      reverseToInTransit: "Reverse to In Transit",
      confirmTitle: "Confirm Load List",
      confirmDescription: "Confirm this load list? It can then be marked in transit.",
      confirming: "Confirming...",
      inTransitTitle: "Mark as In Transit",
      inTransitDescription:
        "This will mark the supplier shipment as in transit to the destination business unit.",
      saveAndMarkInTransit: "Save and Mark In Transit",
      editTransitDetails: "Edit Transit Details",
      editTransitDetailsDescription: "Leave a field blank to clear its saved value.",
      transitDetailsSaved: "Transit details updated",
      transitDetailsInvalid: "Check the liner name and estimated arrival date, then try again.",
      transitDetailsScopeRequired:
        "Select the source business unit before editing transit details.",
      transitDetailsForbidden: "You need permission to manage transit for this business unit.",
      transitDetailsUnavailable:
        "This load list is unavailable for transit edits. Refresh the page and check its status and source business unit.",
      transitDetailsSaveError: "Transit details could not be saved. Try again.",
      updating: "Updating...",
      arrivedTitle: "Mark as Arrived",
      arrivedDescription:
        "This will mark the load list as arrived at the destination business unit and create its draft GRN. Select the receiving warehouse when receiving begins.",
      reverseArrivalTitle: "Reverse Arrival",
      reverseArrivalDescription:
        "This will move the load list back to in transit and delete the untouched draft GRN that was auto-created on arrival.",
      confirmReverseArrival: "Reverse to In Transit",
      cancelBack: "No, Go Back",
      statusUpdateSuccess: "Load list marked as {status}",
      statusUpdateError: "Failed to update load list status",
    },
    linkStockRequisitionsDialog: {
      title: "Link Stock Requisitions",
      description:
        "{supplier} · Choose a load list item, then tick the requisition lines it fulfills.",
      loadListItems: "Load List Items",
      itemCount: "{count, plural, one {# Item} other {# Items}}",
      noItems: "This load list has no items to link.",
      itemLinkedStatus: "{linked} of {total} Linked",
      itemPendingStatus: "{linked} of {total} Linked · {count} Pending",
      fullyLinked: "Fully Linked",
      checkQuantities: "Check Quantities",
      leftToLink: "of {total} {unit} left to link",
      packMatchNote:
        "Showing requisition lines for this item in {pack}. Lines in other packs appear under their own load list item.",
      packOptionMissing: "Pack Option Missing",
      packOptionMissingDescription:
        "This load list item has no pack option, so it can't be matched to requisition lines.",
      packUnitLabel: "{unit} · {qty} base units per pack",
      searchPlaceholder: "Search by requisition number",
      loading: "Loading requisition lines",
      eligibleLoadError: "Could not load requisition lines. Reopen the dialog to try again.",
      noRequisitionsForPack: "No open requisition lines match this item and pack.",
      noSearchResults: "No requisition lines match your search.",
      noRequisitionsSupplier: "Only requisitions for {supplier} are listed.",
      previous: "Previous",
      next: "Next",
      pageOfTotal: "Page {page} of {totalPages} · {total} lines",
      selectColumn: "Select",
      selectLine: "Link {reference}",
      requisition: "Requisition",
      requestedOn: "Requested {date}",
      requested: "Requested",
      outstanding: "Outstanding",
      linkQty: "Link Qty",
      linkQtyFor: "Link quantity for {reference}",
      nothingLeftToLink: "Nothing left to link",
      alreadyLinkedLabel: "Already Linked",
      quantityRequired: "Enter a quantity greater than 0.",
      exceedOutstanding: "{reference} has {limit} outstanding for {pack}. Enter {limit} or less.",
      exceedAvailableLoadListQty:
        "The load list has {limit} remaining for {pack}. Enter {limit} or less.",
      currentLinks: "Current Links",
      linkedStatus: "Linked",
      linkActions: "Actions for {reference}",
      unknownItem: "Unknown item",
      unknownReference: "Unknown reference",
      removeLink: "Remove Link",
      removeLinkSuccess: "Link removed.",
      removeLinkError: "Could not remove the link. Try again.",
      loadListNotModifiable:
        "Add links from the source business unit while the load list is Draft, Confirmed, or In Transit. Refresh to check its current status.",
      linksReady:
        "{count, plural, one {# Link} other {# Links}} Ready Across {itemCount, plural, one {# Item} other {# Items}}",
      nothingSavedYet: "Nothing is saved until you create the links.",
      fixQuantities:
        "Fix {count, plural, one {# quantity} other {# quantities}} before creating links.",
      noPendingLinks: "Tick requisition lines to link them.",
      linkSuccess: "{count, plural, one {# link} other {# links}} created.",
      linkError: "Could not link the requisitions. Try again.",
      staleLoadListItems:
        "The load list changed before the links were submitted. Review the refreshed items and try again.",
      packMismatch:
        "The pack options must match. Untick the mismatched line and choose a requisition line with the same pack option.",
      submit: "Create Links",
      submitCount: "Create {count, plural, one {# Link} other {# Links}}",
      submitting: "Creating...",
      cancel: "Cancel",
    },
    loadListValidation: {
      supplierRequired: "Supplier is required",
      destinationBusinessUnitRequired: "Destination warehouse is required",
      dateInvalid: "Enter a complete, valid date or clear every part of this date.",
    },
    grnsPage: {
      title: "Goods Receipt Notes",
      subtitle: "Manage warehouse receiving and stock entry",
      searchPlaceholder: "Search by GRN number, container, seal number...",
      statusPlaceholder: "Status",
      warehousePlaceholder: "Warehouse",
      allStatus: "All Status",
      allWarehouses: "All Warehouses",
      draft: "Draft",
      receiving: "Receiving",
      paused: "Paused",
      pendingApproval: "Pending Confirmation",
      approved: "Confirmed",
      rejected: "Rejected",
      cancelled: "Cancelled",
      grnNumber: "GRN Number",
      loadList: "Load List",
      supplier: "Supplier",
      warehouse: "Warehouse",
      containerSeal: "Container / Seal",
      receivingDate: "Receiving Date",
      status: "Status",
      receivedBy: "Received By",
      actions: "Actions",
      supplierPrefix: "Supplier: {value}",
      notStarted: "Not started",
      loadError: "Error loading GRNs. Please try again.",
      emptyTitle: "No GRNs found",
      emptyDescription: "GRNs are automatically created when load lists arrive.",
      noValue: "-",
      view: "View",
      submit: "Submit",
      submitForApproval: "Submit for Confirmation",
      submitTitle: "Submit GRN for Confirmation",
      submitDescription: "Submit {grnNumber} for confirmation?",
      submitting: "Submitting...",
      submitSuccess: "GRN submitted for confirmation",
      submitError: "Failed to submit GRN",
      submitMissingReceivedQty: "Enter received quantities for all GRN items before submitting.",
      confirm: "Confirm Receive",
      confirmTitle: "Confirm GRN",
      confirmDescription:
        "Are you sure you want to confirm {grnNumber}? This confirms the received stock staged for putaway. This action cannot be undone.",
      confirming: "Confirming...",
      confirmSuccess: "GRN confirmed successfully",
      confirmError: "Failed to confirm GRN",
      delete: "Delete",
      deleteTitle: "Delete GRN",
      deleteDescription:
        "Are you sure you want to delete {code}? This action cannot be undone. The GRN will be permanently removed from the system.",
      cancel: "Cancel",
      deleting: "Deleting...",
      deleteSuccess: "GRN deleted successfully",
      deleteError: "Failed to delete GRN",
    },
    grnDetailPage: {
      draft: "Draft",
      receiving: "Receiving",
      paused: "Paused",
      pendingApproval: "Pending Confirmation",
      approved: "Confirmed",
      rejected: "Rejected",
      cancelled: "Cancelled",
      loadError: "Failed to load GRN. Please try again.",
      goBack: "Go Back",
      loadListLabel: "Load List: {value}",
      startReceiving: "Start Receiving",
      startingReceiving: "Starting...",
      startReceivingSuccess: "GRN receiving started",
      startReceivingError: "Failed to start GRN receiving",
      grnNotGenerated: "Goods receipt note is not available",
      grnNotGeneratedDescription:
        "Mark the load list as arrived to generate its goods receipt note before receiving.",
      saving: "Saving...",
      saveChanges: "Save Changes",
      submitting: "Submitting...",
      submitForApproval: "Submit for Confirmation",
      confirm: "Confirm Receive",
      grnInformation: "GRN Information",
      grnNumber: "GRN Number",
      loadList: "Load List",
      container: "Container",
      seal: "Seal",
      batchNumber: "Batch Number",
      locationDates: "Business Unit & Dates",
      warehouse: "Warehouse",
      businessUnit: "Business Unit",
      deliveryDate: "Delivery Date",
      receivingDate: "Receiving Date",
      notStarted: "Not started",
      supplierPersonnel: "Supplier & Personnel",
      supplier: "Supplier",
      createdBy: "Created By",
      receivedBy: "Received By",
      checkedBy: "Checked By",
      receiveItemsTab: "Receive Items",
      damageItemsTab: "Damage Items",
      notesTab: "Notes",
      receivedItems: "Received Items",
      receiveItemsEditableDescription: "Enter received quantities and damage information",
      receiveItemsReadonlyDescription: "View received items details",
      itemsCount: "{count} items",
      itemName: "Item Name",
      unitWithQtyPerUnitLabel: "Unit",
      qtyPerUnitInlineLabel: "Qty/Unit: {qty}",
      requestedQtyLabel: "Requested Qty",
      totalQtyLabel: "Total Qty",
      expected: "Expected",
      received: "Received",
      damaged: "Damaged",
      boxes: "Boxes",
      variance: "Variance",
      notes: "Notes",
      addNotesPlaceholder: "Add notes...",
      additionalNotes: "Additional Notes",
      noNotes: "No notes added.",
      additionalNotesPlaceholder: "Add notes for this GRN...",
      confirmTitle: "Confirm GRN",
      confirmDescription:
        "Are you sure you want to confirm {grnNumber}? This confirms the received stock staged for putaway. This action cannot be undone.",
      confirmationNotes: "Confirmation Notes (optional)",
      confirmationNotesPlaceholder: "Add any confirmation notes...",
      confirming: "Confirming...",
      updateSuccess: "GRN updated successfully",
      updateError: "Failed to update GRN",
      submitSuccess: "GRN submitted for confirmation",
      submitError: "Failed to submit GRN",
      confirmSuccess: "GRN confirmed successfully",
      confirmError: "Failed to confirm GRN",
      noValue: "-",
    },
    tabletPicking: {
      linesCount: "{count, plural, one {# Line} other {# Lines}}",
      createdBy: "Created By: {name}",
      createdOn: "Created: {date}",
      unknownUser: "Unknown",
    },
    grnDamagedItemsSection: {
      title: "Damaged Items",
      description: "Report and track damaged or defective items",
      reportDamage: "Report Damage",
      empty: "No damaged items reported",
      item: "Item",
      quantity: "Quantity",
      damageType: "Damage Type",
      descriptionLabel: "Description",
      reportedBy: "Reported By",
      reportedDate: "Reported Date",
      status: "Status",
      actionTaken: "Action Taken",
      actions: "Actions",
      broken: "Broken",
      defective: "Defective",
      missing: "Missing",
      expired: "Expired",
      wrongItem: "Wrong Item",
      other: "Other",
      reported: "Reported",
      processing: "Processing",
      resolved: "Resolved",
      validationError: "Please select an item and enter a valid quantity",
      createSuccess: "Damaged item reported successfully",
      createError: "Failed to report damaged item",
      updateSuccess: "Damaged item updated successfully",
      updateError: "Failed to update damaged item",
      deleteSuccess: "Damaged item deleted successfully",
      deleteError: "Failed to delete damaged item",
      createTitle: "Report Damaged Item",
      createDescription: "Record a damaged or defective item from this GRN",
      itemLabel: "Item *",
      selectItem: "Select an item",
      quantityLabel: "Quantity *",
      damageTypeLabel: "Damage Type *",
      descriptionPlaceholder: "Describe the damage...",
      cancel: "Cancel",
      reporting: "Reporting...",
      report: "Report",
      updateTitle: "Update Damaged Item",
      updateDescription: "Update the action taken and status",
      statusLabel: "Status",
      actionTakenLabel: "Action Taken",
      actionTakenPlaceholder: "Describe the action taken...",
      updating: "Updating...",
      update: "Update",
      deleteTitle: "Delete Damaged Item",
      deleteDescription:
        "Are you sure you want to delete this damaged item record? This action cannot be undone.",
      deleting: "Deleting...",
      delete: "Delete",
      noValue: "-",
    },
    stockRequestsPage: {
      title: "Stock Transfers",
      subtitle: "Manage stock transfers and fulfillment workflow",
      deliveryNotes: "Delivery Notes",
      createRequest: "Create Request",
      searchPlaceholder: "Search stock transfers...",
      statusPlaceholder: "Status",
      priorityPlaceholder: "Priority",
      allStatus: "All Status",
      allPriority: "All Priority",
      draft: "Draft",
      submitted: "Submitted",
      approved: "Approved",
      picking: "Picking",
      picked: "Picked",
      dispatched: "Dispatched",
      received: "Received",
      allocating: "Allocating",
      partiallyAllocated: "Partially Allocated",
      allocated: "Allocated",
      partiallyFulfilled: "Partially Fulfilled",
      fulfilled: "Fulfilled",
      completed: "Completed",
      cancelled: "Cancelled",
      low: "Low",
      normal: "Normal",
      high: "High",
      urgent: "Urgent",
      requestNumber: "Request #",
      requestDate: "Request Date",
      requiredDate: "Required Date",
      requestedByWarehouse: "Requested By",
      requestedToWarehouse: "Requested To",
      requestedByBusinessUnit: "Requesting BU",
      requestedToBusinessUnit: "Fulfilling BU",
      priority: "Priority",
      status: "Status",
      receivedDate: "Received",
      requestedByUser: "Requested By",
      actions: "Actions",
      loadingError: "Error loading stock transfers. Please try again.",
      emptyTitle: "No stock transfers found",
      emptyDescription: "Create your first request to get started.",
      edit: "Edit",
      delete: "Delete",
      submit: "Submit",
      approve: "Approve",
      reject: "Reject",
      dispatch: "Dispatch",
      receive: "Receive",
      cancel: "Cancel",
      noActions: "--",
      noWarehouse: "--",
      noBusinessUnit: "--",
      deleteTitle: "Delete Stock Transfer",
      deleteDescription:
        "Are you sure you want to delete request {code}? This action cannot be undone.",
      deleting: "Deleting...",
      actionRequestLabel: "Request",
      reasonPlaceholder: "Enter reason...",
      processing: "Processing...",
      submitTitle: "Submit Stock Transfer",
      submitDescription: "Submit this stock transfer for approval?",
      approveTitle: "Approve Stock Transfer",
      approveDescription: "Approve this stock transfer?",
      rejectTitle: "Reject Stock Transfer",
      rejectDescription: "Reject this stock transfer? Please provide a reason.",
      dispatchTitle: "Dispatch Stock Transfer",
      dispatchDescription: "Dispatch picked quantities and post outbound inventory movement?",
      completeTitle: "Complete Stock Transfer",
      completeDescription:
        "Complete this stock transfer? This will create stock transactions and update inventory levels.",
      cancelTitle: "Cancel Stock Transfer",
      cancelDescription: "Cancel this stock transfer? Please provide a reason.",
      warehousesMustDiffer: "The requesting and fulfilling warehouses must be different.",
      warehouseUnavailable:
        "A selected warehouse is no longer available. Choose another warehouse.",
      warehouseImmutable: "Warehouses cannot be changed after a stock transfer is created.",
    },
    stockRequestPage: {
      createTitle: "New Stock Transfer",
      createDescription:
        "Request stock from another warehouse. The request number is assigned when you save.",
      editTitle: "Edit {code}",
      editDescription: "Changes apply when you save.",
      viewDescription: "{from} to {to}",
      loading: "Loading stock transfer...",
      loadError: "Failed to load stock transfer.",
      notFound: "Stock transfer not found.",
      notEditable:
        "This stock transfer can't be edited. Only drafts from your warehouse can be changed, and only by users with edit access.",
      viewStockRequest: "View Stock Transfer",
      backToStockRequests: "Back to Stock Transfers",
      statusDraft: "Draft",
      statusSubmitted: "Submitted",
      statusApproved: "Approved",
      statusAllocating: "Allocating",
      statusPartiallyAllocated: "Partially Allocated",
      statusAllocated: "Allocated",
      statusPicking: "Picking",
      statusPicked: "Picked",
      statusDispatched: "Dispatched",
      statusDelivered: "Delivered",
      statusReceived: "Received",
      statusPartiallyFulfilled: "Partially Fulfilled",
      statusFulfilled: "Fulfilled",
      statusCompleted: "Completed",
      statusCancelled: "Cancelled",
      priorityLow: "Low",
      priorityNormal: "Normal",
      priorityHigh: "High",
      priorityUrgent: "Urgent",
      transferTitle: "Transfer",
      transferDescription:
        "Which warehouse sends the stock, when it's needed, and how urgent it is.",
      requestedBy: "Requested By",
      requestedByHint: "Your current warehouse",
      requestedTo: "Requested To",
      requestedToLockedHint: "Set when the transfer was created",
      requestedToBatchHint: "Remove pinned batches to change the warehouse",
      requestDate: "Request Date",
      requiredDate: "Required Date",
      priority: "Priority",
      requestedByUser: "Requested By User",
      receivedDate: "Received Date",
      receivedBy: "Received By",
      itemsTitle: "Items",
      noItemsTitle: "No Items Yet",
      noItemsDescription: "Add at least one item using the New Item row above.",
      noItemsViewDescription: "This stock transfer has no items.",
      notesTitle: "Purpose and Notes",
      notesDescription: "Why the stock is needed and anything the sending warehouse should know.",
      purpose: "Purpose",
      purposePlaceholder: "Restock, store opening, customer order...",
      notes: "Notes",
      notesPlaceholder: "Handling instructions, delivery window...",
      notProvided: "Not provided",
      deliveryNotesTitle: "Delivery Notes",
      noDeliveryNotes: "No delivery notes linked yet.",
      autoBatch: "Auto (FIFO)",
      autoBatchHint: "Oldest stock is picked first",
      batchAvailable: "{qty} available",
      selectRequestedToFirst: "Select Requested To first",
      searchBatch: "Search batch...",
      noBatchesAvailable: "No available batches",
      loadingBatches: "Loading batches...",
      batchInsufficient:
        "This batch has {available} base units available, but {required} are needed.",
      lineItemsRequired: "Add at least one item before saving.",
      summaryTitle: "Summary",
      summaryStatus: "Status",
      summaryFrom: "From",
      summaryTo: "To",
      summaryRequiredBy: "Required By",
      summaryPriority: "Priority",
      summaryItems: "Items",
      unsavedChanges: "Unsaved Changes",
      createAction: "Create Stock Transfer",
      saveChanges: "Save Changes",
      saving: "Saving...",
      cancel: "Cancel",
      discardChanges: "Discard Changes",
      createNote: "Saves as a draft. Submit it when it's ready for approval.",
      pendingEntryNote: "The item in New Item isn't added yet and won't be saved.",
      createdBy: "Requested by {name} · {date}",
      createSuccess: "Stock transfer created",
      updateSuccess: "Stock transfer updated",
      saveFailed: "The stock transfer could not be saved. Please try again.",
      authenticationRequired: "Sign in again before saving this stock transfer.",
      saveForbidden: "You do not have permission to save stock transfers in this business unit.",
      contextRequired: "Select a valid business unit before saving this stock transfer.",
      notDraft: "This stock transfer is no longer a draft. Refresh the page and try again.",
      invalidDetails: "Complete the required stock transfer details before saving.",
      businessUnitsMustDiffer: "The requesting and sending warehouses must be different.",
      businessUnitUnavailable:
        "The selected sending warehouse is no longer available. Choose another warehouse.",
      businessUnitImmutable:
        "The sending warehouse cannot be changed after a stock transfer is created.",
      invalidItems: "Add between 1 and 200 stock transfer items.",
      invalidLine: "One or more stock transfer lines contain invalid values.",
      itemUnavailable: "An item is no longer available. Refresh the item list and try again.",
      unitUnavailable: "A selected unit is no longer available. Reselect the unit and try again.",
      unitMismatch: "A selected unit does not match its item. Reselect the unit and try again.",
      batchUnavailable: "A selected batch is no longer available in the sending warehouse.",
      batchQuantityUnavailable: "A selected batch no longer has enough available quantity.",
      noValue: "--",
      edit: "Edit",
      submit: "Submit",
      approve: "Approve",
      reject: "Reject",
      cancelTransfer: "Cancel Transfer",
      delete: "Delete",
      submitHint:
        "Once submitted, the sending warehouse can approve it and it can no longer be edited.",
      submitTitle: "Submit Stock Transfer",
      submitDescription: "Submit this stock transfer for approval?",
      approveTitle: "Approve Stock Transfer",
      approveDescription: "Approve this stock transfer?",
      rejectTitle: "Reject Stock Transfer",
      rejectDescription: "Reject this stock transfer? Please provide a reason.",
      cancelTitle: "Cancel Stock Transfer",
      cancelDescription: "Cancel this stock transfer? Please provide a reason.",
      deleteTitle: "Delete Stock Transfer",
      deleteDescription: "Delete request {code}? This action cannot be undone.",
      reason: "Reason",
      reasonPlaceholder: "Enter reason...",
      goBack: "No, Go Back",
      processing: "Processing...",
    },
    stockRequestValidation: {
      requestDateRequired: "Request date is required",
      requiredDateRequired: "Required date is required",
      requestedByRequired: "Requested by is required",
      requestedToRequired: "Requested to is required",
      requestingAndFulfillingMustDiffer: "Requested to must be different from requested by",
    },
    receiveStockRequestDialog: {
      title: "Receive Stock Transfer",
      description: "Receive items for request {code}",
      from: "From",
      to: "To",
      requiredDate: "Required Date",
      status: "Status",
      receivedDateLabel: "Received Date",
      itemsToReceive: "Items to Receive",
      item: "Item",
      requested: "Requested",
      dispatched: "Dispatched",
      received: "Received",
      receiveNow: "Receive Now *",
      location: "Location",
      selectLocation: "Select location",
      selectWarehouseFirst: "Select warehouse first",
      notesLabel: "Notes",
      notesPlaceholder: "Any notes about this receipt...",
      cancel: "Cancel",
      receiving: "Receiving...",
      receiveAction: "Receive",
      noWarehouse: "--",
      receiveQtyRequired: "Please enter quantities to receive for at least one item",
      receiveSuccess: "Stock request received successfully.",
      receiveError: "Failed to receive stock transfer",
    },
    receiveStockRequestValidation: {
      receivedDateRequired: "Received date is required",
      receivedQtyMin: "Quantity cannot be negative",
    },
  },
  zh: {
    loginErrors: {
      invalidInput: "请输入电子邮箱地址和密码以登录。",
      invalidCredentials: "电子邮箱或密码不正确。请检查后重试。",
      emailNotConfirmed: "请先验证您的电子邮箱地址再登录。请检查收件箱，或联系管理员寻求帮助。",
      accountUnavailable: "您的账户暂时无法登录。请联系管理员寻求帮助。",
      rateLimited: "登录尝试次数过多。请等待几分钟后重试。",
      unavailable: "暂时无法登录。请几分钟后重试。如果问题持续，请联系管理员。",
      networkError: "暂时无法连接到登录服务。请稍后重试。",
      timeout: "暂时无法连接到登录服务。请稍后重试。",
      vanNotAssigned: "您的账户尚未分配车载仓库。请联系主管完成设置后重试。",
    },
    mobileShell: {
      switchBusinessUnit: "切换业务单元。当前：{name}",
    },
    mobilePickDetail: {
      positivePickQuantity: "请输入大于零且不超过 {quantity} 的数量。",
      wholePackagePickQuantity: "请仅输入整数 {unit}。",
      partialPickReason: "请选择未全部拣货的原因。",
      pickSaved: "拣货已保存。",
      pickSaveFailed: "无法保存此次拣货，请使用相同数量重试。",
      pickClaimLost: "您的拣货占用已过期。请取消并重新扫描以占用此商品。",
      pickStockChanged: "库存或预留已更改。请刷新拣货单并重新选择库位。",
      chooseLocation: "您从哪个库位拣货？",
      chooseLocationHint: "此商品批次在多个库位有库存。请选择实际拣货库位。",
      availableToPickQuantity: "可拣数量：{quantity} {unit}",
      suggestedLocation: "拣货单建议库位",
      loadingLocations: "正在加载拣货库位…",
      previousLocations: "上一页",
      nextLocations: "下一页",
      cancelLocation: "取消",
      batchCode: "批次 {batchCode}",
      quantityToPick: "待拣 {quantity} {unit}",
      pickedLocationQuantity: "{location} · {quantity} {unit}",
      unknownPickedLocation: "未知库位",
      pickUnit: "件",
      availableToPick: "可拣数量",
      remainingQuantityAvailable: "剩余数量可拣",
      otherLocations: "其他库位",
      shortByQuantity: "短缺 {quantity} {unit} · 部分拣货",
      loadMoreLocations: "加载更多库位",
      pickFromLocation: "从 {location} 拣货",
      itemBatchQrRequired: "请扫描商品批次二维码，或粘贴其完整内容。",
      noEligibleSource: "此商品批次没有符合条件的库存。请刷新拣货单，或检查指定批次和库位规则。",
      sourceLookupFailed: "无法加载拣货库位，请重试。",
      sourceForbidden: "您已无权访问此拣货单。",
      startBeforeScan: "请先开始拣货再扫描商品。",
      qrNotOnList: "此商品批次不在待拣货清单中。",
      alreadyPicked: "此商品已全部拣完，请刷新清单。",
      otherPicker: "{name} 正在拣选此商品。",
      differentQr: "此二维码属于其他商品或批次。请取消后切换商品。",
      confirmAlternative: "请使用下方按钮确认所选库位。",
      checkQuantity: "请先检查数量再确认。",
      qrContents: "商品批次二维码内容",
      pasteQr: "粘贴完整二维码内容",
      hideQrEntry: "隐藏二维码输入",
      checkingQr: "正在检查商品和批次…",
      alternativeLocation: "其他拣货库位",
      qrMatches: "商品和批次匹配",
      nextPick: "下一拣货",
      linesLeft: "剩余行数：{count}",
      location: "库位",
      map: "地图",
      pickQuantity: "拣货",
      pickHereInstead: "从此库位拣货",
    },
    mobileDashboard: {
      updatedTime: "更新于 {time}",
      goodMorning: "早上好，{name}",
      goodAfternoon: "下午好，{name}",
      goodEvening: "晚上好，{name}",
      openTasksToday: "今日未完成任务",
      inProgressCount: "{count} 个进行中",
      waitingCount: "{count} 个待处理",
      readyCount: "{count} 个待收货",
      startedCount: "{count} 个已开始",
      pendingCount: "{count} 个待开始",
      receiving: "收货",
      picking: "拣货",
      receivingEmpty: "目前没有待收货",
      pickingEmpty: "目前没有待拣货",
      allCaughtUp: "全部完成",
      noWorkHint: "分配新工作后会立即显示在这里。下拉即可刷新。",
      queueRowAccessibilityLabel: "{title}：{count}。{detail}",
      quickActions: "快捷操作",
      quickReceive: "收货",
      quickPick: "拣货",
      quickScanItem: "扫描商品",
      quickProfile: "个人资料",
      continuePicking: "继续拣货",
      nextUp: "下一个",
      resume: "继续",
      start: "开始",
      linesProgress: "已拣 {picked}/{total} 行",
      lineCount: "行数：{count}",
      resumePicking: "继续拣货",
      startPicking: "开始拣货",
      pickListActionAccessibilityLabel: "{action}：{code}",
      urgentStockRequests: "紧急库存申请：{count}",
      urgentStockRequestsHint: "等待在网页端审核。",
      noUrgentStockRequests: "没有紧急库存申请",
      checkAnItem: "查询商品",
      checkAnItemHint: "扫描商品二维码查看详情。",
      loadError: "无法加载仓库仪表板。",
    },
    common: {
      loading: "加载中...",
      error: "发生错误",
      success: "成功",
      confirm: "确认",
      yes: "是",
      no: "否",
      save: "保存",
      cancel: "取消",
      delete: "删除",
      edit: "编辑",
      create: "创建",
      new: "新建",
      search: "搜索",
      filter: "筛选",
      export: "导出",
      import: "导入",
      print: "打印",
      actions: "操作",
      status: "状态",
      name: "名称",
      code: "代码",
      description: "描述",
      notes: "备注",
      date: "日期",
      quantity: "数量",
      price: "价格",
      total: "总计",
      submit: "提交",
      close: "关闭",
      add: "添加",
      item: "物品",
      items: "物品",
      customer: "客户",
      warehouse: "仓库",
      select: "选择",
      search_: "搜索...",
      view: "查看",
      allStatuses: "所有状态",
      draft: "草稿",
      preparing: "准备中",
      completed: "已完成",
      cancelled: "已取消",
      active: "活跃",
      inactive: "非活跃",
      activate: "启用",
      deactivate: "停用",
      usageCount: "使用次数",
      locked: "(已锁定)",
      loadMore: "加载更多",
      showPassword: "显示密码",
      hidePassword: "隐藏密码",
    },
    transactionEntryErrors: {
      inactive: "请替换或重新启用已停用的商品，然后重试。",
      unavailable: "请替换不可用的商品，然后重试。",
      unauthorized: "请重新登录后重试。",
      forbidden: "请联系管理员获取保存此交易的权限。",
      invalid: "请检查交易明细后重试。",
      notFound: "此交易已不可用。请刷新列表后重试。",
      notDraft: "此交易已不再是草稿。请刷新以查看当前状态。",
      insufficientStock: "库存不足。请检查商品数量后重试。",
      accountingUnavailable: "请联系管理员检查会计设置，然后重试。",
    },
    vanSalesItemPicker: {
      loadFailed: "无法加载此车的商品。",
      retry: "重试",
      empty: "未找到商品",
      noMatches: "没有符合搜索条件的可用商品。",
      noAvailableItems: "此车没有可售商品。",
      noCountableItems: "此车没有可盘点的启用商品。",
      search: "搜索商品…",
      stockQuantity: "库存：{quantity} {unit}",
      alreadyInCount: "已加入盘点",
      countSaveFailed: "无法保存盘点。请重试。",
    },
    forms: {
      required: "此字段为必填项",
      invalid: "无效值",
      saveSuccess: "保存成功",
      saveError: "保存失败",
      deleteConfirm: "确定要删除吗？",
      deleteSuccess: "删除成功",
      deleteError: "删除失败",
      noResults: "未找到结果",
      selectItem: "选择物品...",
      noDataFound: "未找到数据",
    },
    inventoryItemSelect: {
      selectItem: "选择商品",
      allItems: "全部商品",
      searchItems: "按商品编码或名称搜索...",
      noItemsFound: "未找到商品。",
      loadingItems: "正在加载商品...",
      loadError: "无法加载商品。请重新搜索。",
      retryLoadMore: "重试加载更多",
      outOfStock: "缺货",
      lowStock: "低库存",
      stockCount: "库存：{count}",
    },
    transformation: {
      transformations: "转换",
      transformation: "转换",
      template: "模板",
      templates: "模板",
      order: "订单",
      orders: "订单",
      newTransformation: "新转换",
      newTemplate: "新模板",
      transformationOrder: "转换订单",
      transformationTemplate: "转换模板",
      inputMaterials: "输入材料",
      inputMaterial: "输入材料",
      outputProducts: "输出产品",
      totalInputCost: "总输入成本",
      totalOutputCost: "总输出成本",
      costVariance: "成本差异",
      orderDate: "订单日期",
      plannedQuantity: "计划数量",
      plannedQuantityRatioHint: "输入任一整数投入或产出数量，系统将根据模板比例自动计算其余数量。",
      selectTemplateForPlannedQuantities: "请选择转换模板以查看其计划数量。",
      actualQuantity: "实际数量",
      planned: "计划",
      consumed: "消耗",
      produced: "生产",
      unitCost: "单位成本",
      totalCost: "总成本",
      scrap: "废料",
      prepare: "准备",
      complete: "完成",
      cancelOrder: "取消订单",
      prepareOrder: "准备订单？",
      completeOrder: "完成订单？",
      preparing: "准备中",
      orderPrepared: "订单准备成功",
      orderCompleted: "订单完成成功",
      orderCancelled: "订单取消成功",
      notFound: "未找到",
      prepareConfirmation: "这将准备订单并使其准备好完成。",
      completeConfirmation: "这将完成转换，消耗输入材料并生产输出产品。",
      cancelConfirmation: "这将取消订单。此操作无法撤消。",
      manageTemplates: "管理模板",
      manageMaterialTransformations: "管理材料和产品转换",
      orderCode: "订单编号",
      searchOrdersPlaceholder: "按订单编号或备注搜索...",
      noOrdersFound: "未找到转换订单",
      createNewOrder: "从模板创建新的转换订单",
      orderDetails: "订单详情",
      selectTemplate: "选择模板",
      selectWarehouse: "选择仓库",
      warehouseItem: "仓库商品",
      selectWarehouseItem: "选择商品",
      searchWarehouseItems: "按商品编码或名称搜索...",
      noWarehouseItems: "未找到仓库商品。",
      loadingWarehouseItems: "正在加载仓库商品...",
      plannedExecutionDate: "计划执行日期",
      pickDate: "选择日期",
      createFromTemplate: "从模板创建",
      createFromDescription: "从空白开始，或将现有启用模板复制到此业务单位。",
      blankTemplate: "空白模板",
      currentBusinessUnitTemplate: "当前业务单位的现有模板",
      otherBusinessUnitTemplate: "其他业务单位的模板",
      selectCopySource: "选择启用模板",
      searchCopySources: "搜索模板或业务单位...",
      noActiveCopySources: "未找到启用模板",
      copySourceListError: "无法加载模板，请重试。",
      loadingCopySources: "正在加载模板...",
      loadingCopySource: "正在加载模板详情...",
      copySourceLoadError: "加载所选模板失败。",
      copySourceInvalidLayout: "所选模板不包含有效的板材布局。",
      copyIndependenceNotice: "复制的内容可编辑。保存后会创建独立的启用模板，不会更改源模板。",
      copyOfTemplate: "{name} 的副本",
      executeTransformation: "执行转换",
      actualConsumed: "实际消耗",
      actualProduced: "实际生产",
      enterActualQuantities: "输入实际消耗的输入和生产的输出数量",
      difference: "差异",
      exceedsPlanned: "不能超过计划数量",
      wastedQuantity: "浪费数量",
      wasteReason: "浪费原因",
      enterWasteDetails: "如适用，请输入浪费详情",
      optional: "可选",
      tryAdjustingSearchOrStatus: "请调整搜索条件或状态筛选。",
      notAvailable: "无",
      dash: "-",
      templateRequired: "模板为必填项",
      noTemplatesTitle: "还没有转换模板",
      noTemplatesDescription: "创建模板以定义投入物料和产出产品，供后续库存转换单使用。",
      warehouseRequired: "仓库为必填项",
      orderDateRequired: "订单日期为必填项",
      plannedQuantityGreaterThanZero: "计划数量必须大于 0",
      plannedQuantityWholeNumbersOnly: "计划投入和产出数量必须为整数。",
      plannedQuantityInvalidRatio:
        "此数量不符合所选模板的比例，因为它会产生非整数的投入或产出数量。",
      orderCreatedSuccessfully: "转换订单创建成功",
      failedCreateTransformationOrder: "无法创建转换订单。请重试；如果问题仍然存在，请联系管理员。",
      createOrderBusinessUnitUnavailable: "您的业务单位上下文已更改。请刷新页面后重试。",
      createOrderPermissionLost: "您已无权创建转换订单。",
      createOrderTemplateUnavailable: "所选模板已停用或不可用。请选择其他模板。",
      createOrderWarehouseUnavailable: "所选仓库已停用或不可用。请选择其他仓库。",
      createOrderTemplateLinesRequired:
        "所选模板至少需要一个输入和一个主要产出。请更新模板后重试。",
      createOrderTemplateItemUnavailable:
        "所选模板引用了已停用或已删除的物料或计量单位。请在模板中重新启用或替换后重试。",
      searchTemplatesPlaceholder: "按编码或名称搜索模板…",
      loadingTemplates: "正在加载模板…",
      retryLoadingTemplates: "重试加载更多",
      noActiveTemplates: "暂无启用的模板。请先在“管理模板”中创建模板。",
      noMatchingTemplates: "没有匹配的模板。",
      templateListError: "无法加载模板。请重试。",
      expectedYieldQuantityWithUom: "{quantity} {uom}",
      expectedYieldAnnouncement: "预期产出：{lines}",
      expectedYieldLine: "{item} {quantity}",
      orderNotesPlaceholder: "添加此订单的说明或备注",
      createOrder: "创建订单",
      creatingOrder: "正在创建订单...",
      itemColumn: "物料",
      perRunColumn: "每次用量",
      plannedQuantityColumn: "计划数量",
      unitColumn: "单位",
      plannedLineCount: "{count} 行",
      plannedScale: "倍数",
      plannedScaleValue: "模板 ×{multiplier}",
      createPermissionRequired: "您没有创建库存转换的权限。",
      createPermissionRequiredDescription: "请向管理员申请库存转换的创建权限，然后重新加载此页面。",
      failedExecuteTransformation: "无法完成转换订单。请重试；如果问题仍然存在，请联系管理员。",
      completeOrderBusinessUnitUnavailable: "您的业务单位上下文已更改。请刷新页面后重试。",
      completeOrderPermissionLost: "您已无权完成转换订单。",
      completeOrderUnavailable: "此转换订单已不可用。",
      completeOrderStatusChanged: "此订单已不再处于准备中状态。请刷新页面查看当前状态。",
      completeOrderLinesInvalid: "完成订单所提交的明细无效。请刷新订单后重试。",
      completeOrderLinesChanged: "订单明细已更改。请刷新订单后再完成。",
      completeOrderLinesDuplicate: "同一完成明细被重复提交。请刷新订单后重试。",
      completeOrderQuantitiesInvalid: "一个或多个完成数量无效。请检查数量后重试。",
      completeOrderItemUnavailable:
        "此订单引用了已停用或已删除的投入/产出物料或计量单位。请重新启用后再完成订单。如果该物料应保持停用，请取消此订单并使用已修正的模板创建新订单。",
      completeOrderInsufficientStock: "一个或多个投入物料的可用库存不足。请补充或调整库存后重试。",
      failedOrderAction: "处理订单操作失败",
      noReasonProvided: "未提供原因",
      totalExceedsPlanned: "总数超过计划数量",
      totalLessThanPlanned: "总数少于计划数量",
      wasteReasonRequired: "必须填写浪费原因",
      totalAccounted: "已统计总数",
      plannedAdditionalOutputs: "附加产出",
      plannedAdditionalOutputsDescription:
        "定义此模板将生产、但不会显示为主要版面切割项的预定库存物料。",
      noPlannedAdditionalOutputs: "此模板尚未配置附加产出。",
      addAdditionalOutput: "添加附加产出",
      additionalOutputDialogDescription:
        "选择库存物料及每次模板执行的数量。系统会自动使用该物料的基础单位。",
      selectAdditionalOutputItem: "选择产出物料",
      searchAdditionalOutputItems: "搜索库存物料...",
      noAdditionalOutputItems: "未找到符合条件的库存物料。",
      additionalOutputItemsLoadError: "无法加载产出物料，请重试。",
      additionalOutputItemRequired: "必须选择产出物料",
      quantityPerTemplate: "每次模板数量",
      baseUnit: "基础单位",
      selectItemForBaseUnit: "请选择物料",
      baseUnitIsAutomatic: "系统使用物料的基础单位，且不可更改。",
      additionalOutputNotesPlaceholder: "此模板产出的可选备注...",
      additionalOutputImageOptional: "图片（可选）",
      additionalOutputImageChoose: "选择图片",
      additionalOutputImageRequirements: "支持 JPG、PNG、WebP 或 GIF，最大 4 MB。",
      additionalOutputImageRemove: "移除图片",
      additionalOutputImageTooLarge: "请选择不超过 4 MB 的图片。",
      additionalOutputImageInvalid: "请选择有效的 JPG、PNG、WebP 或 GIF 图片。",
      additionalOutputImageUploading: "正在上传图片…",
      additionalOutputImageUploadFailed: "无法上传图片，请重新添加此产出。",
      additionalOutputImageUnavailable:
        "有一张产出图片无法使用。请移除对应的产出项，再使用新图片重新添加。",
      additionalOutputImagesLoading: "正在加载产出图片…",
      additionalOutputImagesLoadError: "无法加载产出图片。",
      additionalOutputImagesRetry: "重新加载图片",
      additionalOutputImagePreview: "产出图片预览",
      additionalOutputImageView: "预览 {item} 的图片",
      additionalOutputImageLoadError: "无法显示此图片。",
      addOutput: "添加产出",
      removeAdditionalOutput: "删除附加产出",
      primaryOutput: "主要产出",
      additionalOutput: "附加产出",
    },
    transformationTemplateDetail: {
      sheetLayoutKind: "板材排版",
      recipeKind: "配方",
      notUsedYet: "尚未用于任何订单",
      usedInOrders: "已用于 {count, plural, other {# 个订单}}",
      consumes: "消耗",
      produces: "产出",
      alsoProduces: "附加产出",
      notCutFromSheet: "非板材切割",
      selectItemHint: "选择物料以查看其切片",
      parentSheetSize: "原板 {size}",
      cutSizeValue: "{width} × {height} {unit}",
      cutSizes: "切割尺寸 {sizes}",
      dimensionValue: "{value} {unit}",
      quantityWithUnit: "{quantity} {unit}",
      pieceRanges: "切片 {ranges}",
      noMappedPieces: "板材上未映射切片",
      piecesLabel: "{count, plural, other {切片}}",
      sheetUsedLabel: "板材利用率",
      leftoversLabel: "{count, plural, other {余料}}",
      leftover: "余料",
      leftoverDescription: "切割后留在板材上的余料",
      unmappedPiece: "未映射到产出物料",
      pieceButtonLabel: "{label}，{size}，{item}",
      unmappedPieceButtonLabel: "{label}，{size}，未映射",
      leftoverButtonLabel: "{label}，余料，{size}",
      piecePosition: "起点距左上角 {x} × {y} {unit}",
      pieceInspectorRegion: "已选切片",
      pieceInspectorHint: "选择板材上的切片以查看其物料和位置。",
      sheetLayoutRegion: "板材排版",
      templateImageRegion: "模板图片",
      viewTemplateImage: "查看模板原图",
      templateImageAlt: "{name} 模板图片",
      noLayoutPreview: "暂无排版预览",
      noInputs: "未配置投入。",
      noOutputs: "未配置产出。",
      description: "描述",
      locked: "已锁定",
    },
    framingDialog: {
      stockHint: "备料 +10%",
      noRateForMode: "无价格",
      configureSection: "配置{section}",
      singleMat: "单层卡纸",
      doubleMat: "双层卡纸",
      tripleMat: "三层卡纸",
      noMatting: "无卡纸",
      noBoardChosen: "未选择板材",
      noneChosen: "未选择",
      noGlazing: "无玻璃",
      border: "边框",
      sheetsLabel: "张",
      addTitle: "配置画框",
      editTitle: "编辑画框",
      chopJoinLede: "按所用部件计费——每种材料单独列为一行。",
      framingLede: "按成品画框整体计费，部件不单独显示。",
      chopJoinMode: "切割拼装",
      framingMode: "整框",
      frameSection: "画框与画心",
      moulding: "框条",
      selectMoulding: "选择框条",
      chooseMouldingFirst: "先选择框条，然后再输入尺寸。",
      mouldingRateMissing: "该框条没有{mode}价格。请先在物料上设置价格。",
      fittingItemsMissing:
        "所选安装配件不可用。请等待目录加载；若问题持续，请在物料主档中检查配件，或取消选择。",
      length: "长",
      width: "宽",
      frameWidth: "框条宽度",
      frameRate: "画框费率",
      quantity: "数量",
      sizeModeArtwork: "画心尺寸",
      sizeModeOutside: "外框尺寸",
      sizeModeArtworkHint: "外框尺寸 = 卡纸外沿 + 2 × 框条宽度。",
      sizeModeOutsideHint: "画心 = 外框尺寸 − 2 × 框条宽度，再减卡纸边宽。",
      mattingSection: "卡纸",
      boardSource: "卡纸提供方",
      storeBoard: "本店",
      customerBoard: "客供",
      addMatLayer: "添加卡纸层",
      topMat: "面层卡纸",
      secondMat: "第二层",
      thirdMat: "第三层",
      removeLayer: "移除第 {position} 层卡纸",
      selectMatBoard: "选择卡纸",
      borderL: "边宽 长",
      borderW: "边宽 宽",
      revealL: "露边 长",
      revealW: "露边 宽",
      ratePerSqIn: "单价 / 平方英寸",
      ratePerInch: "单价 / 英寸 (长+宽)",
      discountRate: "折扣 %",
      topMatHint: "边宽为卡纸外沿到开口的距离。",
      additionalInstructions: "补充说明",
      lowerMatHint: "露边为上层卡纸下方可见的色带。",
      linkAxes: "锁定长宽，使其相等",
      unlinkAxes: "解除锁定，可分别输入",
      linkedHint: "长宽已锁定为相等。解除锁定可输入不等的边宽。",
      unlinkedHint: "长宽可分别输入。",
      matBorder: "卡纸边宽",
      zoomPreview: "放大预览",
      zoomPreviewHint: "按实际比例绘制——四分之一英寸的露边就是四分之一英寸。",
      borderSingleHint: "自卡纸外沿量至开口。",
      borderSharedHint:
        "顶层以下的 {count} 层卡纸各从此边宽中露出 {reveal}″，顶层卡纸剩余 {topFace}″。画框尺寸不变。",
      revealsFixed: "露边 {reveal}″",
      borderTooNarrow: "加宽边宽才能再加一层卡纸——每层占用四分之一英寸。",
      glazingSection: "面料",
      selectGlazing: "选择面料",
      sheets: "张数",
      cutToMatOuter: "按卡纸外沿裁切",
      backingSection: "背板与配件",
      selectBacking: "选择背板",
      flexipoints: "弹性卡钉",
      multipoints: "多点卡钉",
      lSupport: "L 型支架",
      small: "小",
      big: "大",
      fractionFor: "{item} 分数",
      matOuter: "卡纸裁切",
      frameOutside: "外框尺寸",
      footage: "用料长度",
      lineTotal: "行合计",
      billedLinesCount: "客户看到 {count} 个计费行",
      billedAsOneLine: "客户看到一个计费行",
      finishedFrameLine: "成品画框——合并 {count} 项部件",
      cancel: "取消",
      saveChanges: "保存修改",
      addToQuotation: "加入报价单",
      saveToQuotation: "保存至报价单",
    },
    putawayStationPage: {
      title: "上架工作站",
      description: "将待上架库存过账到最终仓库库位。",
      openTasks: "{count} 个待处理任务",
      taskCount: "{count} 个任务",
      searchPlaceholder: "搜索来源、参考号或批次...",
      statusFilter: "任务状态",
      openTasksFilter: "未完成",
      completedTasksFilter: "已完成",
      allTasksFilter: "全部",
      apply: "应用",
      source: "来源",
      item: "物料",
      warehouse: "仓库",
      assignAtPutaway: "上架时选择",
      unit: "单位",
      qtyPerUnit: "每单位数量",
      totalQty: "总数量",
      status: "状态",
      statusPending: "待处理",
      statusPartial: "部分完成",
      statusCompleted: "已完成",
      statusCancelled: "已取消",
      action: "操作",
      loading: "正在加载上架任务...",
      empty: "没有待上架任务",
      refreshing: "正在刷新...",
      select: "选择",
      postTitle: "过账上架",
      reprintTitle: "打印上架标签",
      location: "库位",
      loadingLocations: "正在加载库位...",
      selectLocation: "选择库位",
      batchCode: "批次号",
      quantity: "数量",
      printBoxLabels: "打印箱标签",
      printBoxLabelsDescription: "过账到所选最终库位后打印标签。",
      labelCount: "标签数量",
      qtyPerLabel: "每个标签数量：{count}",
      post: "过账上架",
      postAndPrint: "过账并打印标签",
      postPutawaySuccess: "上架已成功过账",
      postPutawayError: "上架过账失败",
      postExpirationInvalid: "到期日期将超过 9999 年。请在商品类别中缩短有效期，然后重试。",
      postReceiptUnavailable:
        "此任务的收货单已不可用。请刷新任务列表，如果任务仍然显示，请联系库存管理员。",
      postTimezoneInvalid:
        "接收仓库所属业务单元的时区无效。请联系管理员在业务单元设置中更正时区，然后重试。",
      putawayLabelReference: "上架",
      printLabelsSuccess: "箱标签已发送到打印机",
      printLabelsError: "上架已过账，但标签打印失败",
      reprintLabels: "打印标签",
      noLabelsToPrint: "未找到此上架任务的已过账标签",
      reprintLabelsSuccess: "箱标签已发送到打印机",
      reprintLabelsError: "打印上架标签失败",
      selectTask: "选择一个上架任务并过账到最终库位。",
      pagination: "第 {page} 页，共 {totalPages} 页 - {total} 个任务",
      previous: "上一页",
      next: "下一页",
    },
    pagination: {
      rowsPerPage: "每页行数",
      pageOf: "第 {currentPage} 页，共 {totalPages} 页",
      showing: "显示第 {startItem} 到 {endItem} 项，共 {totalItems} 项",
      goToFirstPage: "转到第一页",
      goToPreviousPage: "转到上一页",
      goToNextPage: "转到下一页",
      goToLastPage: "转到最后一页",
      previous: "上一页",
      next: "下一页",
    },
    navigation: {
      loadingDestination: "正在加载{destination}…",
      Home: "首页",
      Dashboard: "仪表板",
      Inventory: "库存",
      "Item Master": "商品主档",
      "Item Categories": "商品类别",
      "Stock In Transit": "在途库存",
      "Create Item": "创建商品",
      "Edit Item": "编辑商品",
      Warehouse: "仓库",
      Location: "库位",
      Warehouses: "仓库",
      "Stock Transactions": "库存交易",
      Reservations: "库存预留",
      "Stock Adjustments": "库存调整",
      "Stock Transfers": "库存调拨",
      "Delivery Notes": "送货单",
      "Pick Lists": "拣货单",
      "Stock Transformations": "库存转换",
      "Transformation Order Details": "转换工单详情",
      "Putaway Station": "上架工作站",
      Manufacturing: "制造",
      Orders: "工单",
      Production: "生产",
      "Reorder Management": "补货管理",
      Sales: "销售",
      "Point of Sale": "销售点",
      "POS Transactions": "POS 交易",
      Customers: "客户",
      Quotation: "报价单",
      Quotations: "报价单",
      "Job Orders": "工单",
      "Sales Orders": "销售订单",
      Invoices: "发票",
      Purchasing: "采购",
      Overview: "概览",
      Suppliers: "供应商",
      "Stock Requisitions": "库存请购",
      "On Order": "在订商品",
      "Load Lists": "装载单",
      "Goods Receipt Notes": "收货单",
      Reports: "报表",
      "Reports Directory": "报表目录",
      "Stock Reports": "库存报表",
      Admin: "管理",
      Users: "用户",
      Roles: "角色",
      "Activity Logs": "活动日志",
      "activity-logs": "活动日志",
      Settings: "设置",
      "Company Settings": "公司设置",
      "Business Units": "业务单元",
      dashboard: "仪表板",
      inventory: "库存",
      items: "商品主档",
      "item-categories": "商品类别",
      "stock-in-transit": "在途库存",
      warehouses: "仓库",
      stock: "库存交易",
      reservations: "库存预留",
      adjustments: "库存调整",
      "stock-requests": "库存调拨",
      "delivery-notes": "送货单",
      "pick-lists": "拣货单",
      transformations: "库存转换",
      putaway: "上架工作站",
      templates: "模板",
      reorder: "补货管理",
      purchasing: "采购",
      overview: "概览",
      suppliers: "供应商",
      "stock-requisitions": "库存请购",
      "on-order": "在订商品",
      "load-lists": "装载单",
      grns: "收货单",
      reports: "报表",
      profile: "我的资料",
      "change-password": "修改密码",
      preferences: "我的偏好设置",
      admin: "管理",
      users: "用户",
      roles: "角色",
      settings: "设置",
      "business-units": "业务单元",
      "Delivery Note": "送货单",
      "Delivery Note Details": "送货单详情",
      "Stock Requisition Details": "库存请购详情",
      "Load List Details": "装载单详情",
      "Stock Transfer Details": "库存调拨详情",
      "GRN Details": "收货单详情",
    },
    quickActions: {
      label: "快捷操作",
      utilitiesLabel: "实用工具",
      addItem: "新增商品",
      newStockRequisition: "新建库存请购",
      newStockRequest: "新建库存申请",
      newQuotation: "新建报价单",
      newSalesOrder: "新建销售订单",
      unitConverter: "单位换算器",
    },
    itemCategorySelect: {
      allCategories: "所有类别",
      selectCategory: "选择类别",
      searchPlaceholder: "搜索类别...",
      empty: "未找到类别",
      loading: "正在加载类别...",
      loadError: "无法加载类别，请重新搜索。",
      retryLoadMore: "重试加载更多",
    },
    itemCategoriesPage: {
      title: "商品类别",
      description: "设置各商品类别中新收货批次的有效期。",
      searchCategories: "搜索类别",
      category: "类别",
      shelfLife: "保质期",
      lastUpdated: "最后更新",
      notSet: "未设置",
      filterByExpiration: "按有效期筛选",
      filterAll: "全部",
      filterSet: "已设置",
      filterNotSet: "未设置",
      filterWithCount: "{label}（{count, number}）",
      durationDays: "{count, number} 天",
      durationMonths: "{count, number} 个月",
      durationYears: "{count, number} 年",
      durationYearsAndMonths: "{years, number} 年 {months, number} 个月",
      empty: "未找到匹配的商品类别。",
      loadError: "无法加载商品类别。",
      retry: "重试",
      viewForbidden: "您没有查看商品类别的权限。",
      editExpirationFor: "编辑{name}的有效期",
      moreActionsFor: "{name}的更多操作",
      expirationRule: "有效期规则",
      noAutomaticExpiration: "不自动设置到期日期",
      noAutomaticExpirationDescription: "仅在手动输入时，批次才会有到期日期。",
      yearsAndMonths: "年和月",
      yearsAndMonthsDescription: "按日历计算的保质期，例如 1 年 6 个月。",
      days: "天",
      daysDescription: "精确天数，范围为 1 到 {max, number} 天。",
      months: "月",
      years: "年",
      durationRangeHint: "{min, number} 到 {max, number}",
      yearsInvalid: "请输入 0 到 {max, number} 之间的整数年。",
      monthsInvalid: "请输入 0 到 {max, number} 之间的整数月。12 个月或以上请改为增加年份。",
      calendarTotalInvalid: "总时长应介于 1 个月与 {maxYears, number} 年之间。",
      invalidDaysDuration: "请输入 1 到 {max, number} 之间的整数天数。",
      previewExpiresOn: "今日收货的批次将于 <strong>{date}</strong> 到期。",
      previewNoExpiration: "此类别的新批次不会有到期日期。",
      previewUnavailable: "有效期有效后将显示到期日期预览。",
      howRuleApplies: "规则适用方式",
      ruleNewBatchesOnly: "仅适用于新批次。现有批次和手动输入的到期日期保持不变。",
      ruleSupplierReceivingDate: "供应商批次从收货单（GRN）的收货日期开始计算。",
      ruleMovesKeepSourceDate: "仓库调拨和送货单收货沿用来源批次的到期日期。",
      invalidSettings: "请检查有效期，然后重试。",
      categoryUnavailable: "此类别已不可用。请关闭此面板并刷新列表。",
      editForbidden: "您没有编辑此类别有效期的权限。",
      signInRequired: "请重新登录以保存此有效期。",
      saveError: "无法保存有效期，请重试。",
      saveSuccess: "有效期已保存。",
      saving: "正在保存…",
    },
    warehouseSelect: {
      allWarehouses: "所有仓库",
      selectWarehouse: "选择仓库",
      searchPlaceholder: "搜索仓库...",
      empty: "未找到仓库。",
      loading: "正在加载仓库...",
    },
    warehouseLocationSelect: {
      noLocation: "无库位",
      selectLocation: "选择库位",
      selectWarehouseFirst: "请先选择仓库",
      searchPlaceholder: "搜索库位...",
      empty: "未找到库位。",
      loading: "正在加载库位...",
    },
    businessUnitSwitcher: {
      company: "公司",
      businessUnit: "业务单位",
      noBusinessUnit: "无业务单位",
      default: "默认",
      loading: "正在加载业务单位...",
      retry: "重试",
      noMatches: "没有匹配的公司或业务单位",
      noCompanyUnits: "该公司暂无可用业务单位",
      noUnits: "暂无可用业务单位",
      searchPlaceholder: "搜索业务单位...",
      selectBusinessUnit: "选择业务单位",
      loadError: "无法加载业务单位",
    },
    businessUnitSelect: {
      selectBusinessUnit: "选择业务单元",
      searchPlaceholder: "搜索业务单元...",
      empty: "未找到业务单元。",
      loading: "正在加载业务单元...",
      selectWarehouse: "选择仓库",
      searchWarehousePlaceholder: "搜索仓库...",
      emptyWarehouses: "未找到仓库。",
      loadingWarehouses: "正在加载仓库...",
    },
    unitConverter: {
      title: "单位换算器",
      description: "在不中断当前工作的情况下，进行美制、公制或两者之间的单位换算。",
      close: "关闭单位换算器",
      conversionMode: "换算模式",
      imperialSystem: "仅英制（美制）",
      metricSystem: "仅公制",
      imperialToMetric: "英制 → 公制",
      metricToImperial: "公制 → 英制",
      measurementType: "测量类型",
      value: "数值",
      valuePlaceholder: "输入数值",
      from: "从",
      to: "到",
      swapUnits: "交换单位",
      result: "结果",
      invalidValue: "请输入有效数字进行换算。",
      length: "长度",
      mass: "质量",
      volume: "容量",
      temperature: "温度",
      inch: "英寸",
      foot: "英尺",
      yard: "码",
      mile: "英里",
      millimeter: "毫米",
      centimeter: "厘米",
      meter: "米",
      kilometer: "千米",
      ounce: "盎司",
      pound: "磅",
      gram: "克",
      kilogram: "千克",
      teaspoon: "茶匙",
      tablespoon: "汤匙",
      fluidOunce: "液量盎司",
      cup: "杯",
      pint: "品脱",
      quart: "夸脱",
      gallon: "加仑",
      milliliter: "毫升",
      liter: "升",
      fahrenheit: "华氏度",
      celsius: "摄氏度",
    },
    manufacturingFloorPage: {
      title: "生产",
      subtitle: "管理生产工单",
      materialShortageBlocksStart: "物料短缺 · 无法开始",
      materialShortage: "检测到物料短缺",
      residualMaterialsNotice: "仓库物料尚未全部发出。此工单可使用余料继续生产。",
      updateSuccess: "生产单已更新",
      updateFailed: "无法更新生产单",
      viewJobOrder: "查看工单",
      jobOrder: "工单",
      jobOrderPreviewDescription: "用于生产参考的工单申请详情。",
      jobOrderLoadError: "无法加载工单详情。",
      retryJobOrder: "重试",
    },
    warehousesPage: {
      title: "仓库管理",
      subtitle: "管理仓库位置和存储设施",
      createWarehouse: "创建仓库",
      searchPlaceholder: "搜索仓库...",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      loadingError: "加载仓库失败。请重试。",
      empty: "未找到仓库",
      location: "位置",
      manager: "负责人",
      contact: "联系方式",
      locations: "库位",
      floorMap: "仓库平面图",
      moreActionsFor: "{name} 的更多操作",
      deleteTitle: "删除仓库",
      deleteDescription: "确定要删除此仓库吗？",
      deleteDescriptionWithName: "确定要删除“{name}”吗？此操作无法撤销。",
      deleteSuccess: "仓库删除成功",
      deleteError: "删除仓库失败",
      notFoundError: "当前业务单位中无法使用此仓库。",
      contextRequiredError: "管理仓库前，请先选择业务单位。",
    },
    pickAllocationScope: {
      scopeInvalid: "请在对应来源仓库内选择有效库位。",
      insufficient: "此范围内可分配库存不足。请选择更大的范围或减少申请数量。",
      sourceUnavailable: "库存来源已变更。请刷新可用库存后重试。",
      alreadyActive: "此送货单已有进行中的拣货单，请打开该拣货单继续。",
      forbidden: "您无权分配此库存。",
      failed: "无法创建拣货单。请刷新后重试。",
      created: "拣货单已创建",

      title: "分配库位（可选）",
      description:
        "不选库位时使用对应仓库的全部范围。选择库位后包含符合条件的下级库位。各仓库在所选范围内遵循先进先出。",
    },
    warehouseLocationsPage: {
      deleteLocation: "删除库位",
      deleteLocationTitle: "删除 {location}？",
      deleteLocationDescription:
        "只能删除空库位。请先移除所有子库位、移走库存，并完成或取消预留和待上架任务。历史记录将予以保留。",
      locationDeleted: "库位已删除",
      deleteLocationError: "无法删除此库位。请刷新后重试。",
      deleteLocationInUse: "无法删除：请先移走库存、释放预留，并完成或取消上架任务。",
      deletingLocation: "正在删除…",
      deleteLocationForbidden: "您没有删除库位的权限。请联系管理员。",

      editConflict: "操作期间库位已发生变更。请刷新后重试。",
      parentLocation: "上级库位",
      parentHelp: "可选。留空表示仓库直属库位；任意库位类型均可包含其他类型。",
      locationPath: "库位地址",
      warehouseRoot: "仓库库位",
      searchLocations: "搜索库位地址",
      hierarchyHelp:
        "打开库位可管理下级库位。容量仅计直接库存；总量包含所有下级库存，并非额外库存。",
      subtreeQuantity: "库存",
      openLocation: "打开 {location}",
      parentInvalid: "请选择同一仓库中的有效上级库位。",
      hierarchyCycle: "库位不能位于自身或其下级之内。请选择其他上级库位。",
      hasChildren: "停用或删除此库位前，请先处理下级库位。",
      locationIsPreferred: "此库位仍是商品的首选库位。请先更改或清除该商品的首选库位，再删除。",
      locationInUse: "更改此库位前，请先移走库存并完成或取消未完成的作业。",
      ownershipImmutable: "请使用库存移动功能将库存转移至其他仓库。",
      typeZone: "区域",
      typeAisle: "通道",
      typeRack: "货架",
      typeShelf: "层板",
      typeBin: "储位",
      typeCrate: "货箱",

      title: "仓库库位",
      subtitle: "管理此仓库的存储库位及其数量容量。",
      addLocation: "添加库位",
      loadErrorTitle: "加载仓库库位失败",
      loadErrorDescription: "请刷新页面后重试。",
      emptyTitle: "暂无库位",
      emptyDescription: "创建第一个仓库库位，以便开始组织库存移动和存储。",
      code: "代码",
      name: "名称",
      type: "类型",
      capacity: "已用 / 最大",
      occupancy: "占用情况",
      status: "状态",
      actions: "操作",
      active: "启用",
      inactive: "停用",
      edit: "编辑",
      disable: "停用",
      enable: "启用",
      editTitle: "编辑库位",
      addTitle: "添加库位",
      editDescription: "更新此仓库的库位详细信息。",
      addDescription: "在此仓库内定义一个存储库位。",
      codeGenerated: "自动生成",
      codeTooLong: "此父级会导致代码超过 100 个字符。请选择层级较浅的父级。",
      codeReadOnly: "代码由系统自动生成。请刷新表单后重试。",
      namePlaceholder: "货架 A",
      locationType: "库位类型",
      selectType: "选择类型",
      maxCapacity: "最大容量",
      maxCapacityPlaceholder: "输入最大数量",
      maxCapacityHelp: "此库位可容纳的最大在手数量。未配置时请留空。",
      activeHelp: "停用的库位不会显示在选择列表中。",
      cancel: "取消",
      saving: "保存中...",
      updateLocation: "更新库位",
      createLocation: "创建库位",
      createdSuccess: "库位创建成功",
      updatedSuccess: "库位已更新",
      createError: "创建库位失败",
      updateError: "更新库位失败",
      capacityPositive: "最大容量必须大于零。",
      invalidLocation: "请检查库位详细信息并输入正数最大容量。",
      codeExists: "生成的代码与其他库位冲突。请刷新后重试。",
      capacityRequiresStorable: "配置最大容量前，请先启用存储。",
      locationNotFound: "此库位已不可用。请刷新页面后重试。",
      capacityEmpty: "空置",
      capacityPartial: "部分占用",
      capacityFull: "已满",
      capacityOver: "超出容量",
      capacityNotConfigured: "—",
      capacityNotStorable: "不可存储",
      addSublocation: "添加下级库位",
      addInside: "在此内添加",
      addSublocationTitle: "添加下级库位",
      addSublocationDescription: "在所选上级库位内创建库位。",
      insideLabel: "所属上级",
      warehouseLevel: "仓库直属",
      changeParent: "更改",
      typeSuggested: "根据此层级的其他库位推荐。",
      typeHelp: "类型仅为标签，任意类型均可包含其他类型。",
      use: "用途",
      useStoreAndPick: "存储并拣货",
      useStoreAndPickHelp: "可在此上架库存并为订单拣货。",
      useStoreOnly: "仅存储",
      useStoreOnlyHelp: "存放库存（如备货或溢出），但不用于拣货。",
      useOrganizeOnly: "仅用于归组",
      useOrganizeOnlyHelp: "用于归组其他库位，自身不存放库存。",
      addressPreview: "完整地址",
      addressPreviewHelp: "显示在拣货单、标签和报表中。",
      addressPreviewEmpty: "输入代码以预览地址。",
      addressPreviewLoading: "正在加载上级库位地址...",
      saveAndAddAnother: "保存并继续添加",
      createSublocation: "创建下级库位",
      emptyChildrenTitle: "{location} 暂无下级库位",
      emptyChildrenDescription:
        "在此添加下级库位。现有库存仍保留在 {location}；请使用库存移动将其放入新的下级库位。",
      structure: "库位结构",
      structureLabel: "库位结构",
      structureDescription: "选择库位以打开。",
      treeLoadingProgress: "正在加载库位：{loaded} / {total}",
      treeRetry: "重试",
      expandAll: "全部展开",
      collapseAll: "全部收起",
      viewAllInTable: "在表格中查看全部 {count} 个",
      treeLoadError: "无法加载这些库位。",
      searchScope: "搜索范围",
      searchThisBranch: "当前分支",
      searchWholeWarehouse: "整个仓库",
      searchInBranch: "在 {location} 中搜索地址",
      showInHierarchy: "在层级中显示",
      move: "移动",
      moreActionsFor: "{code} 的更多操作",
      stockHere: "本库位库存",
      includingSublocations: "含下级库存",
      sublocationCount: "下级库位",
      moveUnavailable: "无法移动：{reason}",
      reasonBranchInUse: "此分支存有库存或有未完成的作业。",
      reasonActiveChildren: "请先停用其 {count} 个启用中的下级库位。",
      reasonParentInactive: "请先启用 {code}。",
      reasonUsedHere: "此库位存有库存或待上架任务。",
      reasonReservedHere: "此处库存已被未完成的拣货单预留。",
      moveTitle: "移动 {location}",
      moveDescription: "移动会重新生成此库位及所有下级库位的代码。移动后请更换打印标签。",
      moveInto: "移入",
      moveExcludedHelp: "此库位及其下级库位不会出现在列表中。",
      moveBlockedTitle: "此分支暂时无法移动",
      moveBlockedDescription: "只有当库位内没有库存或未完成作业时，才能更改其上级库位。",
      blockedOnHand: "{count} 个库位共有在手 {quantity}",
      blockedReserved: "{quantity} 已被未完成的拣货单预留",
      blockedPutaway: "{count} 个待上架任务",
      blockedAlternative: "请先创建新结构，再使用库存移动转移库存。现有库存不会自动重新分配。",
      moveSublocationsImpact:
        "{count, plural, =0 {没有下级库位随之移动。} other {# 个下级库位将随之移动并更新地址。}}",
      moveStockUnchanged: "库存仍保留在原库位；拣货单和标签将显示新地址。",
      moveSubmit: "移动库位",
      moveSuccess: "库位已移动",
      moveError: "移动库位失败",
      close: "关闭",
      useMoveToChangeParent: "如需更改此库位的归属位置，请使用移动功能。",
      renameImpact: "这也会更新 {count} 个下级库位的地址。",
      locationMissingTitle: "未找到库位",
      locationMissingDescription: "该库位可能已被移除，或属于其他业务单元。",
      backToWarehouseLevel: "返回仓库层级",
      emptySearchTitle: "没有匹配的库位",
      emptySearchDescription: "请尝试其他代码、名称或地址，或在整个仓库中搜索。",
      addMultiple: "批量添加",
      addMultipleTitle: "批量添加库位",
      addMultipleSublocationsTitle: "批量添加下级库位",
      addMultipleDescription: "一次最多创建 {max} 个编号库位，例如储位 1 至储位 20。",
      batchNumbering: "名称编号",
      batchFrom: "起始",
      batchTo: "结束",
      batchNamePrefix: "名称前缀",
      batchCapacityEach: "每个库位最大容量",
      batchCreateActive: "创建为启用状态",
      batchPreview: "预览",
      batchPreviewSummary: "新建 {newCount} 个库位",
      batchPreviewError: "无法预览这些库位，请重试。",
      batchAllOrNothing: "全部成功或全部不创建：任一库位失败时，不会创建任何库位。",
      batchCreateButton: "{count, plural, =0 {创建库位} other {创建 # 个库位}}",
      batchCreateError: "创建库位失败",
      batchRangeWholeNumbers: "请输入 0 至 999999 之间的整数。",
      batchRangeLimit: "请输入最多 {max} 个数字的范围，且结束值不小于起始值。",
      batchInvalid: "请检查范围：最多 100 个数字，代码不超过 100 个字符，名称不超过 200 个字符。",
      batchCreated: "已创建 {count} 个库位",
      copyStructure: "复制结构",
      copyTitle: "复制 {location}",
      copyDescription: "以新代码复制此库位及其所有下级库位。可用于重复货架、层板或区域的布局。",
      copyInto: "复制到",
      copyDestinationHelp: "副本会在所选库位下保持相同布局。不可选择此库位自身的分支。",
      copyRename: "名称",
      copyNameFind: "名称中替换（可选）",
      copyNameReplace: "替换为",
      copyRenameHelp: "代码将在保存时自动分配。名称替换留空则保持原名称。",
      copyPreviewSummary: "{count} 个库位",
      copyPreviewError: "无法预览此复制，请重试。",
      copyNotCopied: "会复制类型、用途、容量和启用设置；不会复制库存、预留和平面图位置。",
      copyButton: "{count, plural, =0 {复制库位} other {复制 # 个库位}}",
      copyError: "复制库位失败",
      copyCreated: "已复制 {count} 个库位",
      copyInvalid: "请检查复制的名称和目标位置：代码不得超过 100 个字符，名称不得超过 200 个字符。",
      copyTooLarge: "每次最多复制 200 个库位。请改为复制较小的分支。",
      browse: "浏览",
      browseTitle: "选择库位",
      browseDescription: "展开层级并选择归属位置。",
      showMoreLocations: "再显示 {count} 个",
    },
    warehouseFloorMap: {
      floor: "楼层",
      floorLabel: "{number} 楼",
      floorNumber: "楼层编号",
      selectFloor: "选择楼层",
      searchFloors: "按楼层编号或名称搜索...",
      loadingFloors: "正在加载楼层...",
      noFloors: "未找到已配置的楼层。",
      addFloor: "添加楼层",
      openFloor: "打开楼层",
      invalidFloorNumber: "请输入正整数楼层编号。",
      discardTitle: "放弃未保存的更改？",
      discardDescription: "切换楼层将放弃此平面图的未保存更改。",
      keepEditing: "继续编辑",
      discardChanges: "放弃更改",
      versionConflict: "其他用户已更改此楼层。请重新加载平面图后再次应用您的更改。",
      rackFloorConflict: "此货架已标记在其他楼层。请先在该楼层移除并保存其标记，再在此处标记。",
      invalidMap: "请检查平面图信息。货架必须已启用、属于此仓库，且只能标记一次。",
      reloadError: "平面图已保存，但重新加载失败。请重新加载后再进行更改。",
      reloadMap: "重新加载平面图",
      warehouseUnavailable: "此仓库不可用。请返回仓库列表并选择启用的仓库。",
      signInAgain: "您的会话已过期。请重新登录后保存。",
      title: "仓库平面图",
      subtitle: "选择或添加楼层，上传该楼层平面图，并标记移动拣货中使用的货架。",
      mapName: "地图名称",
      image: "平面图图片",
      uploadImage: "上传图片",
      replaceImage: "替换图片",
      imageHelp: "请使用不超过 10 MB 的 PNG、JPEG 或 WebP 图片。",
      rack: "要标记的货架",
      selectRack: "选择货架",
      searchRack: "搜索货架...",
      noRack: "未找到启用的货架。",
      loadingRacks: "正在加载货架...",
      drawHelp: "选择货架，然后在地图上拖动覆盖其完整范围。",
      mappedRacks: "已标记货架",
      noMappedRacks: "尚未标记任何货架。",
      removeMapping: "移除",
      save: "保存平面图",
      saving: "保存中...",
      loadError: "加载仓库平面图失败。",
      saveSuccess: "仓库平面图已保存。",
      saveError: "保存仓库平面图失败。",
      savePermissionError: "您无权更改此平面图。请联系管理员授予仓库编辑及平面图管理权限。",
      imageRequired: "请先上传平面图图片。",
      imageDecodeError: "无法解码所选图片。请选择有效的 PNG、JPEG 或 WebP 文件。",
      rackRequired: "绘制前请选择货架。",
      mappingTooSmall: "请拖动覆盖完整货架。无法保存点击大小的标记。",
      locationsLink: "管理货架",
      readOnlyTitle: "只读仓库平面图",
      readOnlyDescription: "您可以查看此平面图，但没有权限进行更改。",
      noMapConfigured: "此楼层尚未配置平面图。",
    },
    warehouseForm: {
      createTitle: "创建新仓库",
      editTitle: "编辑仓库",
      createDescription: "填写以下仓库信息以创建新仓库",
      editDescription: "更新以下仓库信息",
      codeLabel: "仓库代码 *",
      nameLabel: "仓库名称 *",
      descriptionLabel: "描述",
      locationInformation: "位置信息",
      contactInformation: "联系信息",
      addressLabel: "地址",
      cityLabel: "城市",
      stateLabel: "州/省",
      postalCodeLabel: "邮政编码",
      countryLabel: "国家",
      phoneLabel: "电话",
      emailLabel: "电子邮箱",
      activeStatusLabel: "启用状态",
      activeStatusDescription: "设置该仓库是否启用并可供使用",
      codePlaceholder: "WH-001",
      namePlaceholder: "输入仓库名称",
      descriptionPlaceholder: "输入描述",
      addressPlaceholder: "街道地址",
      cityPlaceholder: "城市",
      statePlaceholder: "州或省",
      postalCodePlaceholder: "邮政编码",
      countryPlaceholder: "国家",
      phonePlaceholder: "+1 234 567 8900",
      emailPlaceholder: "warehouse@example.com",
      saving: "保存中...",
      createAction: "创建仓库",
      updateAction: "更新仓库",
      createSuccess: "仓库创建成功",
      updateSuccess: "仓库更新成功",
      createError: "创建仓库失败",
      updateError: "更新仓库失败",
      codeConflictError: "此仓库代码已被使用。",
      notFoundError: "当前业务单位中无法使用此仓库。",
      contextRequiredError: "管理仓库前，请先选择业务单位。",
      missingCompany: "用户公司信息不可用",
    },
    warehouseValidation: {
      codeRequired: "仓库代码为必填项",
      codeMax: "仓库代码不能超过50个字符",
      codeFormat: "仓库代码只能包含大写字母、数字和连字符",
      nameRequired: "仓库名称为必填项",
      nameMax: "仓库名称不能超过200个字符",
      descriptionMax: "描述不能超过1000个字符",
      addressMax: "地址不能超过500个字符",
      cityMax: "城市不能超过100个字符",
      stateMax: "州/省不能超过100个字符",
      postalCodeMax: "邮政编码不能超过20个字符",
      countryMax: "国家不能超过100个字符",
      phoneMax: "电话不能超过50个字符",
      emailInvalid: "电子邮箱地址无效",
      emailMax: "电子邮箱不能超过255个字符",
    },
    dashboardPage: {
      goodMorning: "早上好",
      goodAfternoon: "下午好",
      goodEvening: "晚上好",
      greetingWithName: "{greeting}，{name}！",
      greetingWithoutName: "{greeting}！",
      updatedAt: "更新于 {time}",
      refresh: "刷新",
      refreshing: "刷新中",
      loadErrorTitle: "仪表板未能加载",
      loadError: "请检查网络连接，然后重试。",
      refreshError: "刷新失败。当前显示 {time} 的数据。",
      retry: "重试",
      summaryLabel: "今日概览",
      toPick: "待拣货",
      toPickHint: "未完成的拣货单",
      incomingShipments: "到货运输",
      incomingShipmentsHint: "运输中或待接收",
      stockRequests: "库存申请",
      stockRequestsHint: "已提交或已批准",
      urgentCount: "{count} 项紧急",
      allClearTitle: "暂无待办事项",
      allClearDescription: "没有未完成的拣货单、到货或库存申请。",
    },
    warehouseDashboard: {
      operationalQueue: "作业队列",
      queueLabel: "队列",
      pickListTab: "拣货单",
      incomingTab: "到货",
      requestsTab: "库存申请",
      requestsTabShort: "申请",
      noItemsToPick: "没有未完成的拣货单",
      noIncomingDeliveries: "没有在途到货",
      noPendingRequests: "没有待处理的库存申请",
      documentColumn: "单据",
      priorityColumn: "优先级",
      statusColumn: "状态",
      createdByColumn: "创建人",
      supplierColumn: "供应商",
      requestedByColumn: "申请人",
      itemsColumn: "项目",
      createdColumn: "创建日期",
      etaColumn: "预计到达",
      requiredColumn: "需求日期",
      actionColumn: "操作",
      open: "打开",
      itemsCount: "{count} 个项目",
      shownCount: "显示 {shown} / {total}",
      viewAllPickLists: "查看全部拣货单",
      viewAllLoadLists: "查看全部装货单",
      viewAllStockRequests: "查看全部库存申请",
      today: "今天",
      lateDate: "已延误 · {date}",
      noEta: "无预计到达",
      unknownUser: "未知",
      unknownSupplier: "未知供应商",
      status_pending: "待处理",
      status_in_progress: "进行中",
      status_paused: "已暂停",
      status_in_transit: "运输中",
      status_receiving: "接收中",
      status_submitted: "已提交",
      status_approved: "已批准",
      status_other: "其他",
      priority_high: "高",
      priority_urgent: "紧急",
      stockAttention: "库存预警",
      outOfStock: "缺货",
      belowReorder: "低于补货点",
      noOutOfStockItems: "没有缺货商品",
      noLowStockItems: "没有低于补货点的商品",
      reorderAt: "补货点 {qty}",
      viewAllInventory: "查看全部库存",
      recentStockMovements: "最近库存移动",
      noRecentStockMovements: "没有最近的库存移动",
      movementType_in: "入库",
      movementType_out: "出库",
      movementType_transfer: "调拨",
      movementType_adjustment: "调整",
      movementType_other: "移动",
      justNow: "刚刚",
      minutesAgo: "{count} 分钟前",
      hoursAgo: "{count} 小时前",
    },
    operationsOverview: {
      title: "运营概览",
      rangeLabel: "日期范围",
      range7: "近 7 天",
      range14: "近 14 天",
      range30: "近 30 天",
      loadErrorTitle: "概览未能加载",
      loadError: "请检查网络连接，然后重试。",
      retry: "重试",
      showTable: "显示表格",
      showChart: "显示图表",
      dateColumn: "日期",
      movementsTitle: "入库与出库",
      movementsSubtitle: "每日交易行数 · 近 {days} 天",
      stockIn: "入库",
      stockOut: "出库",
      stockInShort: "入",
      stockOutShort: "出",
      movementsAria: "近 {days} 天每日入库与出库交易行数：入库 {inTotal}，出库 {outTotal}。",
      healthTitle: "库存健康",
      healthSubtitle: "本业务单元的在库商品 · 当前",
      itemsLabel: "个商品",
      inStock: "库存正常",
      belowReorder: "低于补货点",
      outOfStock: "缺货",
      fullyReserved: "已全部预留",
      healthAria:
        "{total} 个商品的库存健康：{inStock} 个正常，{belowReorder} 个低于补货点，{fullyReserved} 个已全部预留，{outOfStock} 个缺货。",
      arrivalsTitle: "预计到货",
      arrivalsSubtitle: "按预计到达日期的装货单 · 未来 14 天",
      overdueCount: "{count} 个已逾期",
      arrivalsColumn: "到货数",
      arrivalsAria: "未来 14 天预计到达的装货单：共 {total} 个，{overdue} 个已逾期。",
      pipelineTitle: "入库流程",
      pipelineSubtitle: "按阶段统计的未完成装货单 · 共 {total} 个",
      stage_confirmed: "已确认",
      stage_in_transit: "运输中",
      stage_arrived: "已到达",
      stage_receiving: "接收中",
      stage_pending_approval: "待审批",
      workAgeTitle: "未完成工作账龄",
      workAgeSubtitle: "自创建以来的天数 · 当前",
      workAgeLegend: "账龄区间",
      age_under1: "不足 1 天",
      age_1to3: "1–3 天",
      age_4to7: "4–7 天",
      age_over7: "超过 7 天",
      workPickLists: "拣货单",
      workStockRequests: "库存申请",
      workIncoming: "到货",
      workAgeAria:
        "{label}：不足 1 天 {under1} 个，1 至 3 天 {d1to3} 个，4 至 7 天 {d4to7} 个，超过 7 天 {over7} 个。",
      expiringTitle: "即将过期",
      expiringSubtitle: "未来 90 天内到期的有库存批次，按到期日排序",
      expiredCount: "{count} 个已过期",
      withinSevenDays: "{count} 个 7 天内到期",
      itemColumn: "商品",
      batchColumn: "批次",
      warehouseColumn: "仓库",
      onHandColumn: "现有库存",
      expiresColumn: "到期日",
      statusColumn: "状态",
      expiresToday: "今天到期",
      daysLeft: "剩余 {count} 天",
      expiresOn: "{date} 到期",
      noExpiringBatches: "未来 90 天内没有批次到期",
      openReports: "打开报表",
      slowTitle: "呆滞库存",
      slowSubtitle: "超过 90 天无移动，最久的在前",
      slowItemsLabel: "个有库存的商品",
      noSlowMoving: "所有在库商品在近 90 天内都有移动",
      daysIdle: "{count} 天",
      neverMoved: "无移动记录",
      noArrivals: "未来 14 天内没有到期的装货单",
      noInbound: "没有未完成的装货单",
      noOpenWork: "没有未完成的拣货单、库存申请或到货",
    },
    notificationsPage: {
      title: "通知",
      subtitle: "及时了解重要事件。",
      filter: "筛选",
      all: "全部",
      unread: "未读",
      empty: "未找到通知。",
      emptyMenu: "还没有通知。",
      new: "新",
      markAsRead: "标记为已读",
      viewAll: "查看全部",
      reorderTitle: "补货预警",
      reorderCriticalTitle: "紧急补货预警",
      reorderStockoutTitle: "缺货预警",
      reorderStockoutMessage: "{itemName} 在所有仓库的可用库存为 {availableStock} 个单位。",
      reorderBelowPointMessage:
        "{itemName} 在所有仓库的可用库存为 {availableStock} 个单位，低于补货点 {reorderPoint}。",
      reorderFallbackMessage: "所有仓库的可用库存已低于补货点。",
    },
    userMenu: {
      myProfile: "我的资料",
      myPreferences: "我的偏好设置",
      changePassword: "修改密码",
      logOut: "退出登录",
      signingOut: "正在退出登录…",
      farewell: "下次见",
      farewellNamed: "下次见，{name}",
    },
    profilePage: {
      title: "我的资料",
      subtitle: "查看账户信息并更新个人资料",
      loadErrorTitle: "无法加载资料",
      loadError: "无法加载您的资料，请刷新页面重试。",
      accountTitle: "账户",
      accountDescription: "由管理员管理的登录信息",
      username: "用户名",
      email: "邮箱",
      company: "公司",
      memberSince: "注册时间",
      lastLogin: "最近登录",
      notAvailable: "暂无",
      personalTitle: "个人信息",
      personalDescription: "更新团队可见的姓名和电话",
      firstName: "名",
      lastName: "姓",
      phone: "电话",
      saveChanges: "保存更改",
      saveSuccess: "资料已更新",
      saveError: "无法保存您的资料，请重试。",
      firstNameRequired: "名为必填项",
      firstNameTooLong: "名不能超过 100 个字符",
      lastNameTooLong: "姓不能超过 100 个字符",
      phoneTooLong: "电话不能超过 50 个字符",
      rolesTitle: "角色",
      rolesDescription: "分配给您的角色及其适用的业务单元",
      allBusinessUnits: "所有业务单元",
      noRoles: "您尚未被分配任何角色。",
    },
    changePasswordPage: {
      title: "修改密码",
      subtitle: "更新您的登录密码",
      formTitle: "新密码",
      formDescription: "请输入当前密码，然后设置新密码。其他已登录的设备将被退出登录。",
      currentPassword: "当前密码",
      newPassword: "新密码",
      confirmPassword: "确认新密码",
      newPasswordHint: "至少使用 {min} 个字符。",
      submit: "修改密码",
      saveSuccess: "密码已修改",
      currentPasswordRequired: "请输入当前密码",
      newPasswordTooShort: "新密码至少需要 {min} 个字符",
      newPasswordTooLong: "新密码不能超过 {max} 个字符",
      confirmPasswordMismatch: "两次输入的密码不一致",
      errorInvalidInput: "请检查密码字段后重试。",
      errorCurrentIncorrect: "当前密码不正确",
      errorSamePassword: "新密码不能与当前密码相同",
      errorWeakPassword: "新密码强度不足，请使用更长且字符组合更丰富的密码。",
      errorRateLimited: "尝试次数过多，请稍等几分钟后重试。",
      errorUnavailable: "无法修改您的密码，请重试。",
    },
    preferencesPage: {
      title: "我的偏好设置",
      subtitle: "自定义应用偏好和显示设置",
      displayTitle: "显示",
      displayDescription: "自定义应用的外观和使用体验",
    },
    fontSizeSettings: {
      title: "字体大小",
      description: "调整整个应用中的文本大小",
      size_small: "小",
      size_medium: "中",
      size_large: "大",
      size_extraLarge: "特大",
      preview: "预览：文本将在所选大小下这样显示。",
    },
    accessDeniedPage: {
      title: "拒绝访问",
      resourceNeedAll: "你需要拥有以下所有资源的访问权限：{resources}",
      resourceNeedOne: "你至少需要拥有以下其中一个资源的访问权限：{resources}",
      resourceNeedView: "你需要拥有 {resource} 的查看权限",
      noPermission: "你没有权限访问此资源",
      supportMessage: "如果你认为这是错误，请联系系统管理员申请访问权限。",
      goBack: "返回",
      goHome: "前往首页",
      logout: "退出登录",
      loading: "加载中...",
      errorCode: "错误代码：403 - 禁止访问",
    },
    sessionInvalidDialog: {
      title: "您的会话已结束",
      description: "为了保障账户安全，当前会话已失效。请重新登录后继续。",
      action: "返回登录",
      redirecting: "正在退出...",
    },
    chartOfAccountsPage: {
      title: "会计科目表",
      subtitle: "管理总账会计科目",
      newAccount: "新建科目",
      searchPlaceholder: "按科目编号或名称搜索...",
      accountType: "科目类型",
      allTypes: "所有类型",
      allStatus: "所有状态",
      totalAccounts: "科目总数",
      assets: "资产",
      liabilities: "负债",
      revenue: "收入",
      accountNumber: "科目编号",
      accountName: "科目名称",
      type: "类型",
      level: "层级",
      system: "系统",
      systemAccount: "系统",
      loading: "正在加载科目...",
      empty: "未找到科目",
      unknown: "未知",
      viewActions: "操作",
      active: "启用",
      inactive: "停用",
      asset: "资产",
      liability: "负债",
      equity: "权益",
      expense: "费用",
      cogs: "销货成本",
    },
    journalsPage: {
      title: "会计分录",
      subtitle: "查看和管理总账分录",
      newJournalEntry: "新建分录",
      searchPlaceholder: "按分录编号、描述或参考号搜索...",
      source: "来源",
      allSources: "所有来源",
      totalEntries: "分录总数",
      posted: "已过账",
      draft: "草稿",
      totalDebits: "借方合计",
      journalCode: "分录编号",
      date: "日期",
      reference: "参考",
      debit: "借方",
      credit: "贷方",
      loading: "正在加载分录...",
      empty: "未找到分录",
      viewJournalEntry: "查看分录",
      printJournalEntry: "打印分录",
      ar: "应收",
      ap: "应付",
      inventory: "库存",
      manual: "手工",
    },
    journalEntryFormDialog: {
      loadAccountsError: "加载科目失败",
      minLinesError: "分录至少需要 2 行",
      unbalancedError: "分录未平衡",
      unbalancedDescription: "借方：{debits}，贷方：{credits}",
      accountRequiredError: "所有行都必须选择科目",
      debitCreditRequiredError: "分录必须同时包含借方和贷方",
      createError: "创建分录失败",
      createSuccess: "分录创建成功",
      createSuccessDescription: "分录编号：{journalCode}",
      title: "新建手工分录",
      description: "创建包含借贷分录行的手工分录",
      postingDate: "过账日期",
      referenceCode: "参考号",
      referencePlaceholder: "例如：REF-001",
      descriptionLabel: "描述",
      descriptionPlaceholder: "输入描述",
      journalLines: "分录行",
      addLine: "添加行",
      account: "科目",
      selectAccount: "选择科目",
      lineDescriptionPlaceholder: "行描述",
      debit: "借方",
      credit: "贷方",
      totals: "合计",
      totalDebit: "借方合计",
      totalCredit: "贷方合计",
      difference: "差额",
      balanced: "平衡",
      notBalanced: "未平衡",
      creating: "创建中...",
      createAction: "创建分录",
    },
    journalEntryViewDialog: {
      postError: "过账分录失败",
      postSuccess: "分录过账成功",
      postSuccessDescription: "{journalCode} 已过账到总账",
      title: "分录：{journalCode}",
      noDescription: "无描述",
      postingDate: "过账日期",
      sourceModule: "来源模块",
      referenceCode: "参考号",
      postedAt: "过账时间",
      journalLines: "分录行",
      lineNumber: "行号",
      account: "科目",
      descriptionLabel: "描述",
      debit: "借方",
      credit: "贷方",
      totals: "合计：",
      balanced: "已平衡",
      outOfBalance: "未平衡",
      difference: "差额：{amount}",
      createdAt: "创建时间",
      lastUpdated: "最后更新",
      posting: "过账中...",
      postToGl: "过账到总账",
    },
    generalLedgerPage: {
      title: "总分类账",
      subtitle: "查看科目明细交易",
      export: "导出",
      print: "打印",
      account: "科目",
      selectAccount: "选择科目...",
      fromDate: "开始日期",
      toDate: "结束日期",
      loading: "加载中...",
      viewLedger: "查看账簿",
      openingBalance: "期初余额",
      closingBalance: "期末余额",
      totalDebits: "借方合计",
      totalCredits: "贷方合计",
      netChange: "净变动",
      date: "日期",
      journalCode: "分录编号",
      descriptionLabel: "描述",
      source: "来源",
      reference: "参考",
      debit: "借方",
      credit: "贷方",
      balance: "余额",
      noTransactions: "所选期间没有交易记录",
      notAvailable: "-",
    },
    trialBalancePage: {
      title: "试算平衡表",
      subtitle: "核对借方与贷方是否相等",
      export: "导出",
      print: "打印",
      asOfDate: "截止日期",
      loading: "加载中...",
      generateReport: "生成报表",
      asOf: "截止至",
      balanced: "已平衡",
      notBalanced: "未平衡",
      totalDebits: "借方合计",
      totalCredits: "贷方合计",
      difference: "差额",
      accountNumber: "科目编号",
      accountName: "科目名称",
      type: "类型",
      debit: "借方",
      credit: "贷方",
      noActivity: "所选期间没有科目活动",
      total: "合计",
      notAvailable: "-",
    },
    adminUsersPage: {
      title: "用户管理",
      subtitle: "管理用户并分配角色",
      searchPlaceholder: "按邮箱、用户名或姓名搜索用户...",
      all: "全部",
      active: "启用",
      inactive: "停用",
      user: "用户",
      username: "用户名",
      created: "创建时间",
      loadError: "加载用户失败。请重试。",
      emptyTitle: "未找到用户",
      emptyDescription: "请尝试调整搜索或筛选条件。",
      manageRoles: "管理角色",
      viewPermissions: "查看权限",
      deactivate: "停用",
      activate: "启用",
      statusUpdatedActive: "用户 {email} 已启用",
      statusUpdatedInactive: "用户 {email} 已停用",
      statusUpdateError: "更新用户状态失败",
    },
    adminActivityLogsPage: {
      title: "活动日志",
      subtitle: "查看用户活动和系统访问事件",
      searchPlaceholder: "搜索活动、操作者或实体...",
      timeRange: "时间范围",
      today: "今天",
      yesterday: "昨天",
      last7Days: "最近 7 天",
      last30Days: "最近 30 天",
      customRange: "自定义",
      startDate: "开始日期",
      endDate: "结束日期",
      outcome: "结果",
      source: "来源",
      allOutcomes: "全部结果",
      allSources: "全部来源",
      succeeded: "成功",
      failed: "失败",
      web: "网页",
      mobile: "手机",
      tablet: "平板",
      api: "API",
      system: "系统",
      applyFilters: "应用筛选",
      resetFilters: "重置筛选",
      time: "时间",
      activity: "活动",
      actor: "操作者",
      resource: "资源",
      loadError: "加载活动日志失败。请重试。",
      emptyTitle: "未找到活动",
      emptyDescription: "请尝试调整日期范围或筛选条件。",
      unknownActor: "未知操作者",
      noStatus: "无状态",
    },
    adminUserRolesDialog: {
      title: "管理角色 - {name}",
      description: "分配角色会授予该业务单元的访问权限；移除最后一个角色会撤销访问权限。",
      currentRoles: "当前角色",
      noRoles: "尚未分配角色",
      unknownBusinessUnit: "未知业务单元",
      assignNewRole: "分配新角色",
      role: "角色",
      businessUnit: "业务单元",
      selectRole: "选择角色",
      selectBusinessUnit: "选择业务单元",
      system: "系统",
      assignRole: "分配角色",
      assigning: "分配中...",
      selectRoleAndBusinessUnit: "请选择角色和业务单元",
      roleAssignedSuccess: "角色已分配，并已授予业务单元访问权限",
      roleAssignedError: "角色分配失败",
      roleAlreadyAssignedError: "该用户已在所选业务单元中拥有此角色。",
      roleManagementForbiddenError: "您无权管理所选业务单元的角色。",
      roleSelectionStaleError: "所选用户、角色或业务单元已不可用。请刷新后重试。",
      roleAssignmentMissingError: "此角色分配已被移除。",
      roleRemovedSuccess: "角色已移除，业务单元访问权限已更新",
      roleRemovedError: "角色移除失败",
    },
    adminUserPermissionsDialog: {
      title: "有效权限 - {name}",
      description: "汇总该用户所有已分配角色的权限",
      activePermissions: "{count} 项有效权限",
      searchPlaceholder: "按资源搜索权限...",
      noSearchResults: '没有权限匹配搜索 "{query}"',
      noPermissions: "该用户尚未分配任何权限。",
      resource: "资源",
      showingSummary: "显示 {filtered} / {total} 项权限",
    },
    adminRolesPage: {
      title: "角色管理",
      subtitle: "管理角色及其权限",
      createRole: "创建角色",
      searchPlaceholder: "按角色名称或描述搜索...",
      role: "角色",
      type: "类型",
      created: "创建时间",
      loadError: "加载角色失败。请重试。",
      emptyTitle: "未找到角色",
      emptyDescription: "请尝试调整搜索条件。",
      noDescription: "无描述",
      system: "系统",
      custom: "自定义",
      permissions: "权限",
      cannotDeleteSystemRoles: "无法删除系统角色",
      roleDeletedSuccess: "角色“{name}”删除成功",
      roleDeletedError: "删除角色失败",
      deleteTitle: "确定吗？",
      deleteDescription: "此操作将永久删除角色“{name}”。该操作无法撤销。",
      deleting: "删除中...",
    },
    adminRolePermissionsDialog: {
      title: "管理权限 - {name}",
      description: "选择权限并自定义该角色对每个资源可执行的操作。",
      systemRole: "系统角色",
      searchPlaceholder: "按资源或描述搜索权限...",
      noSearchResults: '没有权限匹配搜索 "{query}"',
      noPermissionsInSystem: "系统中未找到权限。",
      available: "可用：",
      assignedSummary: "已分配 {assigned} / {total} 项权限",
      shownSummary: "（显示 {count} 项）",
      saving: "保存中...",
      saveChanges: "保存更改",
      permissionsUpdatedSuccess: "权限更新成功",
      permissionsUpdatedError: "权限更新失败",
      viewPermissionRequiredError: "必须先启用查看权限，才能分配其他操作或细分权限。",
      additionalCapabilities: "其他细分权限",
      moduleAccessDescription: "模块访问权限及相关细分控制",
      permissionCount: "{count} 项权限",
      actionUnavailable: "{action}不可用",
      modules: {
        deliveryNotes: "送货单",
        pickLists: "拣货单",
      },
      capabilities: {
        receiveDeliveryNotes: "接收送货单",
        receiveDeliveryNotesDescription: "允许开始、记录、审核和提交送货单收货。",
        startGrnReceiving: "开始收货单收货",
        startGrnReceivingDescription: "允许将草稿收货单及其关联的已到货装载单转为收货中状态。",
        confirmGrnReceiving: "确认收货单收货",
        confirmGrnReceivingDescription: "允许确认已提交的收货单，并完成其关联装载单的收货。",
        linkStockRequisitions: "关联库存请购",
        linkStockRequisitionsDescription: "允许在草稿或已确认的装载单上添加和移除库存请购关联。",
        markLoadListInTransit: "将装载单标记为在途",
        markLoadListInTransitDescription: "允许将已确认的装载单转为在途并更新在途库存。",
        markLoadListArrived: "将装载单标记为已到达",
        markLoadListArrivedDescription: "允许将运输中的装载单标记为已到达，并创建其关联收货单。",
        viewAssignedPickLists: "仅查看已分配的拣货单",
        viewAssignedPickListsDescription:
          "启用后，仅显示分配给当前用户的拣货单；禁用后，显示当前业务单位内的所有拣货单。",
        printBatchQr: "打印商品批次二维码",
        printBatchQrDescription: "允许从商品的库位标签页打印商品批次库位二维码标签。",
        viewCustomerSpecialPrices: "查看客户特殊价格",
        viewCustomerSpecialPricesDescription: "允许查看客户专属的商品价格层级价格。",
        manageCustomerSpecialPrices: "管理客户特殊价格",
        manageCustomerSpecialPricesDescription: "允许创建、编辑和停用客户专属的商品价格层级价格。",
        manageWarehouseFloorMap: "管理仓库平面图",
        manageWarehouseFloorMapDescription:
          "在同时授予仓库编辑权限时，允许上传平面图图片并更改货架映射。",
      },
    },
    adminCreateRoleDialog: {
      title: "创建新角色",
      description: "创建新角色，并可选择从现有角色复制权限",
      roleName: "角色名称",
      roleNamePlaceholder: "例如：仓库经理",
      descriptionLabel: "描述",
      descriptionPlaceholder: "描述该角色的用途和职责",
      copyPermissionsFrom: "从以下角色复制权限（可选）",
      selectRolePlaceholder: "选择要复制权限的角色",
      system: "（系统）",
      copySummary: "将从“{name}”复制 {count} 项权限",
      creating: "创建中...",
      createRole: "创建角色",
      roleNameRequired: "角色名称为必填项",
      roleCreatedSuccess: "角色“{name}”创建成功",
      roleCreatedWithCopySuccess: "角色“{name}”创建成功，并已从“{source}”复制权限",
      roleCreateError: "创建角色失败",
    },
    adminEditRoleDialog: {
      title: "编辑角色",
      description: "更新角色名称和描述",
      roleName: "角色名称",
      roleNamePlaceholder: "例如：仓库经理",
      descriptionLabel: "描述",
      descriptionPlaceholder: "描述该角色的用途和职责",
      updating: "更新中...",
      updateRole: "更新角色",
      roleNameRequired: "角色名称为必填项",
      roleUpdatedSuccess: "角色“{name}”更新成功",
      roleUpdateError: "更新角色失败",
    },
    adminSettings: {
      layout: {
        backToSettings: "返回设置",
      },
      index: {
        title: "设置",
        subtitle: "配置系统级设置和偏好",
        companyTitle: "公司信息",
        companyDescription: "公司详细信息和自动编码补零设置",
        businessUnitTitle: "业务单元设置",
        businessUnitDescription: "配置当前业务单元的专属设置",
        financialTitle: "财务设置",
        financialDescription: "配置税率、付款条款和发票设置",
        inventoryTitle: "库存设置",
        inventoryDescription: "设置库存阈值、计价方法和单位偏好",
        posTitle: "POS 设置",
        posDescription: "配置销售点、收据和支付选项",
        workflowTitle: "工作流设置",
        workflowDescription: "管理审批工作流和自动化规则",
        integrationTitle: "集成设置",
        integrationDescription: "配置 API 密钥、Webhook 和第三方集成",
        securityTitle: "安全与访问",
        securityDescription: "设置密码策略、会话超时和安全选项",
      },
      pages: {
        errorTitle: "错误",
        yourBusinessUnit: "你的业务单元",
        noBusinessUnitSelectedTitle: "未选择业务单元",
        noBusinessUnitSelectedDescription: "请选择一个业务单元以配置其设置。",
        companyTitle: "公司信息",
        companyDescription: "管理公司详细信息、联系方式和自动编码补零设置",
        companyLoadError: "加载公司设置失败",
        businessUnitTitle: "业务单元设置",
        businessUnitDescription: "配置 {name} 的专属设置",
        businessUnitLoadError: "加载业务单元设置失败",
        financialTitle: "财务设置",
        financialDescription: "配置税率、付款条款和发票设置",
        financialLoadError: "加载财务设置失败",
        inventoryTitle: "库存设置",
        inventoryDescription: "配置库存阈值、计价方法和跟踪选项",
        inventoryLoadError: "加载库存设置失败",
        posTitle: "POS 设置",
        posDescription: "配置销售点、收据和支付选项",
        posLoadError: "加载 POS 设置失败",
        workflowTitle: "工作流设置",
        workflowDescription: "配置审批工作流和自动化规则",
        workflowLoadError: "加载工作流设置失败",
        integrationTitle: "集成设置",
        integrationDescription: "配置 API 密钥、Webhook 和第三方集成",
        integrationLoadError: "加载集成设置失败",
        securityTitle: "安全与访问",
        securityDescription: "配置密码策略、会话超时和安全选项",
        securityLoadError: "加载安全设置失败",
      },
      common: {
        saveChanges: "保存更改",
      },
      generatedCodePadding: {
        title: "自动编码补零",
        description: "设置所有业务单元中新编码的最少数字位数。选择 1 表示不在数字前补零。",
        documentDigits: "单据编码的数字位数",
        warehouseLocationDigits: "仓库库位每一级的数字位数",
        example: "示例：{example}",
        changeWarning: "更改编码格式会影响所有业务单元中新生成的编码。",
        save: "保存补零设置",
        confirmTitle: "确认编码补零设置",
        confirmDescription: "新编码将采用所选位数，并按现有编号顺序继续生成。",
        digitChange: "从 {previous, number} 位改为 {next, number} 位",
        apply: "应用补零设置",
        applying: "正在应用补零设置…",
        saveSuccess: "已保存自动编码补零设置",
        saveError: "无法保存补零设置。请重试。",
        invalidPadding:
          "单据编码请选择 1 至 {documentMax} 位，仓库库位每一级请选择 1 至 {locationMax} 位。",
      },
      companyForm: {
        saveSuccess: "公司设置更新成功",
        saveError: "更新公司设置失败",
        basicInformationTitle: "基本信息",
        basicInformationDescription: "核心公司详情与标识信息",
        companyCode: "公司代码",
        companyCodePlaceholder: "ABC123",
        companyName: "公司名称 *",
        companyNamePlaceholder: "我的公司有限公司",
        legalName: "法定名称",
        legalNamePlaceholder: "我的公司有限责任公司",
        taxId: "税号",
        taxIdPlaceholder: "123-45-6789",
        contactInformationTitle: "联系信息",
        contactInformationDescription: "公司的主要联系信息",
        email: "电子邮箱",
        emailPlaceholder: "contact@company.com",
        phone: "电话",
        phonePlaceholder: "+1 (234) 567-8900",
        addressTitle: "地址",
        addressDescription: "公司实际地址",
        addressLine1: "地址行 1",
        addressLine1Placeholder: "主街 123 号",
        addressLine2: "地址行 2",
        addressLine2Placeholder: "100 室",
        city: "城市",
        cityPlaceholder: "纽约",
        state: "州/省",
        statePlaceholder: "NY",
        postalCode: "邮政编码",
        postalCodePlaceholder: "10001",
        country: "国家",
        countryPlaceholder: "美国",
        preferencesTitle: "偏好设置",
        preferencesDescription: "公司范围的偏好和设置",
        currencyCode: "货币代码",
        currencyCodePlaceholder: "USD",
        activeStatus: "启用状态",
        activeStatusDescription: "启用或停用公司",
      },
      businessUnitForm: {
        saveSuccess: "业务单元设置更新成功",
        saveError: "更新业务单元设置失败",
        monday: "星期一",
        tuesday: "星期二",
        wednesday: "星期三",
        thursday: "星期四",
        friday: "星期五",
        saturday: "星期六",
        sunday: "星期日",
        identityTitle: "业务单元标识",
        identityDescription: "自定义该业务单元在系统中的显示方式",
        displayName: "显示名称",
        displayNamePlaceholder: "纽约市中心门店",
        displayNameDescription: "覆盖界面中的业务单元名称",
        shortCode: "简称代码",
        shortCodePlaceholder: "NYC-DT",
        shortCodeDescription: "用于收据和内部用途",
        localContactTitle: "本地联系信息",
        localContactDescription: "该业务单元专属的联系资料",
        localEmail: "本地邮箱",
        localEmailPlaceholder: "nyc.downtown@company.com",
        localPhone: "本地电话",
        localPhonePlaceholder: "+1 (555) 123-4567",
        managerName: "负责人姓名",
        managerNamePlaceholder: "John Smith",
        physicalLocationTitle: "实际位置",
        physicalLocationDescription: "业务单元的实际地址",
        addressLine1: "地址行 1",
        addressLine1Placeholder: "456 Broadway",
        addressLine2: "地址行 2",
        addressLine2Placeholder: "2 楼",
        city: "城市",
        cityPlaceholder: "New York",
        state: "州/省",
        statePlaceholder: "NY",
        postalCode: "邮政编码",
        postalCodePlaceholder: "10013",
        country: "国家",
        countryPlaceholder: "USA",
        operatingHoursTitle: "营业时间",
        operatingHoursDescription: "设置该地点的营业时段",
        openingTime: "开始营业时间",
        closingTime: "结束营业时间",
        daysOpen: "营业日",
        timezone: "时区",
        timezonePlaceholder: "America/New_York",
        timezoneDescription: "未设置时默认使用公司时区",
        timezoneInvalid: "请输入有效的时区名称，例如 Asia/Manila，或将此字段留空。",
        receiptCustomizationTitle: "收据自定义",
        receiptCustomizationDescription: "自定义该业务单元的收据内容",
        receiptHeader: "收据抬头",
        receiptHeaderPlaceholder: "纽约市中心门店\n456 Broadway, Floor 2\nNew York, NY 10013",
        receiptHeaderDescription: "显示在收据顶部的文本",
        receiptFooter: "收据页脚",
        receiptFooterPlaceholder: "感谢您的惠顾！",
        receiptFooterDescription: "显示在收据底部的文本",
      },
      financialForm: {
        saveSuccess: "财务设置更新成功",
        saveError: "更新财务设置失败",
        taxSettingsTitle: "税务设置",
        taxSettingsDescription: "配置默认税率和计算方式",
        defaultTaxRate: "默认税率 (%)",
        defaultTaxRateDescription: "默认应用于发票",
        autoCalculateTax: "自动计算税费",
        autoCalculateTaxDescription: "自动为交易计算税费",
        paymentTermsTitle: "付款条款与财年",
        paymentTermsDescription: "配置默认付款条件和财年设置",
        defaultPaymentTerms: "默认付款条款（天）",
        defaultPaymentTermsDescription: "净付款到期天数",
        fiscalYearStart: "财年开始（MM-DD）",
        fiscalYearStartPlaceholder: "01-01",
        fiscalYearStartDescription: "格式：MM-DD（例如 04-01 表示 4 月 1 日）",
        invoiceSettingsTitle: "发票设置",
        invoiceSettingsDescription: "配置发票编号和前缀",
        invoicePrefix: "发票前缀",
        invoicePrefixPlaceholder: "INV-",
        invoiceStartNumber: "发票起始编号",
        quoteSettingsTitle: "报价单设置",
        quoteSettingsDescription: "配置报价单编号和前缀",
        quotePrefix: "报价单前缀",
        quotePrefixPlaceholder: "QT-",
        quoteStartNumber: "报价单起始编号",
        creditNoteSettingsTitle: "贷项通知单设置",
        creditNoteSettingsDescription: "配置贷项通知单前缀",
        creditNotePrefix: "贷项通知单前缀",
        creditNotePrefixPlaceholder: "CN-",
      },
      inventoryForm: {
        saveSuccess: "库存设置更新成功",
        saveError: "更新库存设置失败",
        unitSettingsTitle: "单位设置",
        unitSettingsDescription: "配置默认计量单位",
        defaultUnitOfMeasure: "默认计量单位",
        defaultUnitOfMeasurePlaceholder: "pcs",
        defaultUnitOfMeasureDescription: "新建商品的默认计量单位",
        stockThresholdTitle: "库存阈值设置",
        stockThresholdDescription: "配置低库存和紧急库存提醒",
        lowStockThreshold: "低库存阈值",
        lowStockThresholdDescription: "达到该数量时触发警告",
        criticalStockThreshold: "紧急库存阈值",
        criticalStockThresholdDescription: "达到该数量时触发严重警报",
        valuationTitle: "计价设置",
        valuationDescription: "配置库存计价方法",
        valuationMethod: "计价方法",
        valuationMethodPlaceholder: "选择计价方法",
        valuationMethodDescription: "用于库存计价的方法",
        defaultPricingTier: "默认价格层级",
        defaultPricingTierPlaceholder: "srp",
        defaultPricingTierDescription: "用于销售商品价格和库存估值报表的默认层级代码",
        allocationTitle: "分配与库存控制设置",
        allocationDescription: "配置分配和库存控制选项",
        autoAllocation: "自动分配",
        autoAllocationDescription: "自动为订单分配库存",
        allowNegativeStock: "允许负库存",
        allowNegativeStockDescription: "允许库存数量变为负数",
        pickingPolicyTitle: "拣货验证",
        pickingPolicyDescription: "控制移动端拣货必须遵循已分配仓库和准确库位的严格程度",
        pickingPolicy: "拣货策略",
        pickingPolicyPlaceholder: "选择拣货策略",
        pickingPolicyBatchOnly: "仅批次",
        pickingPolicyBatchAndWarehouse: "批次和仓库",
        pickingPolicyBatchAndRack: "批次、仓库和准确库位",
        pickingPolicyHelp:
          "始终验证商品、批次代码和原始收货时间。使用有效的替代库存来源时需要确认。",
        stockRequisitionDocumentTitle: "库存请购 PDF",
        stockRequisitionDocumentDescription: "配置库存请购打印和下载文件中显示的金额字段",
        showSrPdfUnitPrice: "显示单价",
        showSrPdfUnitPriceDescription: "在库存请购 PDF 中包含单价列",
        showSrPdfLineTotal: "显示行总计",
        showSrPdfLineTotalDescription: "在库存请购 PDF 中包含行总计列",
        showSrPdfTotalAmount: "显示总金额",
        showSrPdfTotalAmountDescription: "在库存请购 PDF 中包含单据总金额行",
        trackingTitle: "跟踪设置",
        trackingDescription: "配置批号、序列号和条码",
        trackLotNumbers: "跟踪批号",
        trackLotNumbersDescription: "为商品启用批号跟踪",
        trackSerialNumbers: "跟踪序列号",
        trackSerialNumbersDescription: "为商品启用序列号跟踪",
        barcodeFormat: "条码格式",
        barcodeFormatPlaceholder: "EAN-13、UPC 等",
        barcodeFormatDescription: "首选条码格式",
      },
      posForm: {
        saveSuccess: "POS 设置更新成功",
        saveError: "更新 POS 设置失败",
        receiptSettingsTitle: "收据设置",
        receiptSettingsDescription: "配置收据抬头、页脚和打印选项",
        receiptHeader: "收据抬头",
        receiptHeaderPlaceholder: "公司名称\n123 Main St\nCity, State ZIP",
        receiptHeaderDescription: "显示在收据顶部的文本",
        receiptFooter: "收据页脚",
        receiptFooterPlaceholder: "感谢您的惠顾！",
        receiptFooterDescription: "显示在收据底部的文本",
        showLogoOnReceipt: "收据显示 Logo",
        showLogoOnReceiptDescription: "在打印收据上显示公司 Logo",
        autoPrintReceipt: "自动打印收据",
        autoPrintReceiptDescription: "完成销售后自动打印收据",
        discountSettingsTitle: "折扣设置",
        discountSettingsDescription: "配置折扣选项和限制",
        allowDiscounts: "允许折扣",
        allowDiscountsDescription: "在 POS 中启用折扣功能",
        maximumDiscount: "最大折扣 (%)",
        maximumDiscountDescription: "允许的最大折扣百分比",
        managerApprovalThreshold: "经理审批阈值",
        managerApprovalThresholdDescription: "超过该金额的折扣需要经理审批",
        paymentSettingsTitle: "支付设置",
        paymentSettingsDescription: "配置支付和钱箱选项",
        cashDrawerEnabled: "启用钱箱",
        cashDrawerEnabledDescription: "启用钱箱功能",
        defaultPaymentMethod: "默认支付方式",
        defaultPaymentMethodPlaceholder: "cash",
        defaultPaymentMethodDescription: "POS 交易的默认支付方式",
      },
      integrationForm: {
        saveSuccess: "集成设置更新成功",
        saveError: "更新集成设置失败",
        apiSettingsTitle: "API 设置",
        apiSettingsDescription: "配置外部集成的 API 访问",
        enableApi: "启用 API",
        enableApiDescription: "允许外部系统访问 API",
        webhookSettingsTitle: "Webhook 设置",
        webhookSettingsDescription: "配置实时事件通知的 Webhook",
        webhookUrl: "Webhook URL",
        webhookUrlPlaceholder: "https://example.com/webhook",
        webhookUrlDescription: "接收 Webhook 通知的地址",
        webhookSecret: "Webhook 密钥",
        webhookSecretPlaceholder: "输入 Webhook 密钥",
        webhookSecretDescription: "用于校验 Webhook 签名的密钥",
        accountingIntegrationTitle: "会计集成",
        accountingIntegrationDescription: "连接会计软件",
        accountingSoftware: "会计软件",
        accountingSoftwarePlaceholder: "选择会计软件",
        accountingSoftwareDescription: "选择你的会计软件集成",
        enableSync: "启用同步",
        enableSyncDescription: "自动与会计软件同步数据",
        ecommerceIntegrationTitle: "电商集成",
        ecommerceIntegrationDescription: "连接电商平台",
        ecommercePlatform: "电商平台",
        ecommercePlatformPlaceholder: "Shopify、WooCommerce 等",
        ecommercePlatformDescription: "你的电商平台名称",
      },
      securityForm: {
        saveSuccess: "安全设置更新成功",
        saveError: "更新安全设置失败",
        sessionSettingsTitle: "会话设置",
        sessionSettingsDescription: "配置用户会话超时",
        sessionTimeout: "会话超时（分钟）",
        sessionTimeoutDescription: "在此时间未操作后，用户将被自动登出",
        passwordPolicyTitle: "密码策略",
        passwordPolicyDescription: "配置密码要求和复杂度",
        minimumPasswordLength: "最小密码长度",
        minimumPasswordLengthDescription: "要求的最少字符数",
        requireUppercase: "要求大写字母",
        requireUppercaseDescription: "密码必须包含大写字母",
        requireLowercase: "要求小写字母",
        requireLowercaseDescription: "密码必须包含小写字母",
        requireNumbers: "要求数字",
        requireNumbersDescription: "密码必须包含数字",
        requireSpecialCharacters: "要求特殊字符",
        requireSpecialCharactersDescription: "密码必须包含特殊字符",
        authenticationSettingsTitle: "认证设置",
        authenticationSettingsDescription: "配置 MFA 和认证选项",
        requireMfa: "要求多因素认证",
        requireMfaDescription: "对所有用户强制启用 MFA",
        loginSecurityTitle: "登录安全",
        loginSecurityDescription: "配置登录失败次数限制和锁定设置",
        maxLoginAttempts: "最大登录尝试次数",
        maxLoginAttemptsDescription: "锁定前允许的最大失败次数",
        lockoutDuration: "锁定时长（分钟）",
        lockoutDurationDescription: "失败尝试后账户被锁定的时长",
        passwordExpiryTitle: "密码过期",
        passwordExpiryDescription: "配置密码过期设置",
        passwordExpiryDays: "密码有效期（天）",
        passwordExpiryDaysDescription: "密码过期前的天数（0 表示永不过期）",
      },
      workflowForm: {
        saveSuccess: "工作流设置更新成功",
        saveError: "更新工作流设置失败",
        purchaseOrderApprovalTitle: "采购订单审批",
        purchaseOrderApprovalDescription: "配置采购订单的审批流程",
        requireApproval: "需要审批",
        purchaseOrderRequireApprovalDescription: "采购订单在处理前需要审批",
        approvalThreshold: "审批阈值",
        purchaseOrderApprovalThresholdDescription: "超过该金额的采购订单需要审批",
        autoApproveBelow: "低于此值自动批准",
        autoApproveBelowDescription: "低于该金额的采购订单自动批准",
        stockRequestApprovalTitle: "库存调拨审批",
        stockRequestApprovalDescription: "配置库存调拨的审批流程",
        stockRequestRequireApprovalDescription: "库存调拨在处理前需要审批",
        stockRequestApprovalThresholdDescription: "超过该数值的库存调拨需要审批",
        deliveryNoteApprovalTitle: "送货单审批",
        deliveryNoteApprovalDescription: "配置送货单的审批流程",
        deliveryNoteRequireApprovalDescription: "送货单在处理前需要审批",
        notificationSettingsTitle: "通知设置",
        notificationSettingsDescription: "配置工作流邮件通知",
        sendEmailNotifications: "发送邮件通知",
        sendEmailNotificationsDescription: "为工作流事件发送邮件通知",
        notificationEmail: "通知邮箱",
        notificationEmailPlaceholder: "notifications@company.com",
        notificationEmailDescription: "接收工作流通知的邮箱地址",
      },
    },
    salesPage: {
      title: "销售管理",
      subtitle: "管理客户、订单、报价单和发票",
      totalCustomers: "客户总数",
      totalCustomersDescription: "活跃客户账户",
      totalRevenue: "总收入",
      totalRevenueDescription: "本月",
      outstandingCredit: "未收回信用额",
      outstandingCreditDescription: "客户余额",
      pendingOrders: "待处理订单",
      pendingOrdersDescription: "等待履约",
      quickAccess: "快捷入口",
      pointOfSale: "销售终端",
      pointOfSaleDescription: "面向到店客户的快速结账",
      customers: "客户",
      customersDescription: "管理客户账户",
      quotations: "报价单",
      quotationsDescription: "创建和管理报价单",
      salesOrders: "销售订单",
      salesOrdersDescription: "处理销售订单",
      invoices: "发票",
      invoicesDescription: "生成并跟踪发票",
      goTo: "前往",
    },
    customersPage: {
      title: "客户主数据",
      subtitle: "管理客户账户",
      createCustomer: "创建客户",
      searchPlaceholder: "搜索客户...",
      typePlaceholder: "类型",
      allTypes: "所有类型",
      customer: "客户",
      contact: "联系方式",
      location: "地点",
      creditLimit: "信用额度",
      balance: "余额",
      typeCompany: "公司",
      typeGovernment: "政府",
      typeIndividual: "个人",
      loadError: "加载客户失败。请重试。",
      empty: "未找到客户。创建第一个客户以开始使用。",
      deleteTitle: "删除客户",
      deleteDescription: "确定要删除此客户吗？",
      deleteDescriptionWithName: "确定要删除“{name}”吗？此操作无法撤销。",
      deleteSuccess: "客户删除成功",
      deleteError: "删除客户失败",
    },
    customerSpecialPrices: {
      tab: "特殊价格",
      title: "客户特殊价格",
      description: "为此客户覆盖已配置的商品价格层级。",
      addPrice: "添加特殊价格",
      searchPlaceholder: "按商品编码或名称搜索...",
      allStatuses: "全部状态",
      item: "商品",
      tier: "价格层级",
      specialPrice: "特殊价格",
      effectivePeriod: "生效期间",
      status: "状态",
      active: "启用",
      inactive: "停用",
      noEndDate: "无结束日期",
      emptyTitle: "暂无特殊价格",
      emptyDescription: "为此客户添加商品价格层级覆盖。",
      loadError: "加载客户特殊价格失败。",
      createTitle: "添加客户特殊价格",
      editTitle: "编辑客户特殊价格",
      createDescription: "选择商品价格层级并设置客户特殊价格。",
      editDescription: "更新价格、日期或启用状态。商品和层级保持不变。",
      selectItem: "选择商品",
      searchItems: "搜索商品...",
      noItems: "未找到商品",
      selectTier: "选择价格层级",
      price: "价格",
      currency: "币种",
      effectiveFrom: "生效日期",
      effectiveTo: "结束日期",
      activePrice: "启用价格",
      itemRequired: "商品为必填项",
      tierRequired: "价格层级为必填项",
      priceRequired: "价格为必填项",
      priceMinimum: "价格不能为负数",
      effectiveFromRequired: "生效日期为必填项",
      invalidDateRange: "结束日期必须晚于或等于生效日期",
      standardPrice: "标准价：{price}",
      createSuccess: "客户特殊价格已创建",
      updateSuccess: "客户特殊价格已更新",
      saveError: "保存客户特殊价格失败",
      deleteTitle: "删除客户特殊价格",
      deleteDescription: "删除 {item} 的 {tier} 价格？",
      deleteSuccess: "客户特殊价格已删除",
      deleteError: "删除客户特殊价格失败",
      saving: "保存中...",
    },
    customerForm: {
      editTitle: "编辑客户",
      createTitle: "创建新客户",
      editDescription: "更新下方客户信息",
      createDescription: "填写以下客户信息以创建新客户",
      generalTab: "常规",
      billingTab: "账单",
      shippingTab: "收货",
      paymentTab: "付款",
      termsTab: "条款",
      customerCode: "客户编码",
      customerCodePlaceholder: "CUST-001",
      customerType: "客户类型",
      selectType: "选择类型",
      typeIndividual: "个人",
      typeCompany: "公司",
      typeGovernment: "政府",
      customerName: "客户名称",
      customerNamePlaceholder: "输入客户名称",
      email: "电子邮箱",
      emailPlaceholder: "customer@email.com",
      phone: "电话",
      phonePlaceholder: "+1-555-0000",
      mobile: "手机",
      mobilePlaceholder: "+1-555-0001",
      website: "网站",
      websitePlaceholder: "www.customer.com",
      taxId: "税号",
      taxIdPlaceholder: "TAX-12345678",
      contactPersonOptional: "联系人（可选）",
      name: "姓名",
      contactNamePlaceholder: "John Doe",
      contactEmailPlaceholder: "john@email.com",
      contactPhonePlaceholder: "+1-555-0002",
      address: "地址",
      addressPlaceholder: "街道地址",
      city: "城市",
      cityPlaceholder: "城市",
      state: "州/省",
      statePlaceholder: "州/省",
      postalCode: "邮政编码",
      postalCodePlaceholder: "邮政编码",
      country: "国家",
      selectCountry: "选择国家",
      sameAsBilling: "与账单地址相同",
      paymentTerms: "付款条件",
      selectPaymentTerms: "选择付款条件",
      paymentCash: "现金",
      paymentDueOnReceipt: "收货即付",
      paymentNet30: "30天账期",
      paymentNet60: "60天账期",
      paymentNet90: "90天账期",
      paymentCod: "货到付款",
      creditLimit: "信用额度",
      creditLimitPlaceholder: "0.00",
      notes: "备注",
      notesPlaceholder: "附加备注",
      activeCustomer: "启用客户",
      missingCompany: "用户公司信息不可用",
      createSuccess: "客户创建成功",
      updateSuccess: "客户更新成功",
      createError: "创建客户失败",
      updateError: "更新客户失败",
      saving: "保存中...",
      updateCustomer: "更新客户",
      createCustomer: "创建客户",
    },
    customerValidation: {
      customerCodeRequired: "客户编码为必填项",
      customerCodeFormat: "编码只能包含大写字母、数字和连字符",
      customerNameRequired: "客户名称为必填项",
      invalidEmail: "电子邮箱地址无效",
      phoneRequired: "电话为必填项",
      billingAddressRequired: "账单地址为必填项",
      billingCityRequired: "账单城市为必填项",
      billingStateRequired: "账单州/省为必填项",
      billingPostalCodeRequired: "账单邮政编码为必填项",
      billingCountryRequired: "账单国家为必填项",
      shippingAddressRequired: "收货地址为必填项",
      shippingCityRequired: "收货城市为必填项",
      shippingStateRequired: "收货州/省为必填项",
      shippingPostalCodeRequired: "收货邮政编码为必填项",
      shippingCountryRequired: "收货国家为必填项",
      creditLimitMin: "信用额度必须大于或等于 0",
    },
    employeesPage: {
      title: "销售员工",
      subtitle: "管理销售人员、负责区域和佣金比例",
      addEmployee: "新增员工",
      totalEmployees: "员工总数",
      activeEmployees: "{count} 名启用",
      avgCommissionRate: "平均佣金比例",
      avgCommissionRateDescription: "所有员工平均值",
      territoriesCovered: "覆盖区域",
      territoriesCoveredDescription: "唯一地点数",
      employees: "员工",
      employeesDescription: "查看和管理员工",
      searchPlaceholder: "按姓名、编码或邮箱搜索...",
      firstName: "名",
      lastName: "姓",
      role: "角色",
      commissionRate: "佣金比例",
      territories: "区域",
      noEmployeesFound: "未找到员工",
      noTerritories: "无区域",
      moreCount: "另外 {count} 个",
      manageTerritories: "区域",
      showingEmployees: "显示第 {from} 到 {to} 条，共 {total} 名员工",
      previous: "上一页",
      next: "下一页",
      pageOf: "第 {page} / {totalPages} 页",
      salesAgent: "销售代表",
      salesManager: "销售经理",
      territoryManager: "区域经理",
    },
    employeeForm: {
      createTitle: "新增员工",
      editTitle: "编辑员工",
      createDescription: "创建新的销售员工账户",
      editDescription: "更新员工信息",
      employeeCode: "员工编码",
      employeeCodePlaceholder: "EMP-001",
      role: "角色",
      selectRole: "选择角色",
      firstName: "名",
      firstNamePlaceholder: "John",
      lastName: "姓",
      lastNamePlaceholder: "Doe",
      email: "电子邮箱",
      emailPlaceholder: "john@example.com",
      phone: "电话",
      phonePlaceholder: "+63 912 345 6789",
      commissionRate: "佣金比例 (%)",
      commissionRatePlaceholder: "5.00",
      commissionRateDescription: "该员工可获得的销售佣金百分比",
      activeStatus: "启用状态",
      activeStatusDescription: "停用员工无法分配到新发票",
      creatingSuccess: "员工创建成功",
      updatingSuccess: "员工更新成功",
      saveError: "保存员工失败",
      createAction: "创建员工",
      saveChanges: "保存更改",
      creating: "创建中...",
      employeeCodeRequired: "员工编码为必填项",
      firstNameRequired: "名为必填项",
      lastNameRequired: "姓为必填项",
      invalidEmail: "电子邮箱地址无效",
      commissionRateRange: "佣金比例必须在 0 到 100 之间",
    },
    territoryManagementDialog: {
      title: "管理区域",
      description: "为 {name}（{code}）分配区域",
      assignedTerritories: "已分配区域",
      addTerritory: "新增区域",
      noTerritories: "尚未分配区域",
      noTerritoriesDescription: "点击“新增区域”进行分配",
      primary: "主要",
      removePrimary: "取消主要",
      setAsPrimary: "设为主要",
      city: "城市",
      selectCity: "选择城市",
      regionState: "地区/州",
      selectRegion: "选择地区",
      primaryTerritory: "主要区域",
      primaryTerritoryDescription: "主要区域将用于自动分配",
      territoryAssignedSuccess: "区域分配成功",
      territoryAssignError: "新增区域失败",
      territoryRemovedSuccess: "区域移除成功",
      territoryRemoveError: "移除区域失败",
      territoryPrimaryAdded: "区域已设为主要",
      territoryPrimaryRemoved: "区域已取消主要",
      territoryPrimaryError: "更新区域失败",
      cityRequired: "城市为必填项",
      regionStateRequired: "地区/州为必填项",
    },
    salesOrdersPage: {
      title: "销售订单",
      subtitle: "处理和管理客户订单",
      createOrder: "创建订单",
      searchPlaceholder: "搜索订单...",
      orderNumber: "订单号",
      customer: "客户",
      orderDate: "订单日期",
      expectedDelivery: "预计交付",
      amount: "金额",
      loadError: "加载销售订单失败。请重试。",
      empty: "未找到销售订单。创建第一个订单以开始使用。",
      fromQuotation: "来自 {number}",
      overdue: "逾期",
      itemsCount: "{count} 个项目",
      confirm: "确认",
      invoice: "发票",
      createJobOrder: "创建工单",
      viewJobOrder: "查看工单",
      moreActions: "更多操作",
      cancelOrder: "取消订单",
      cancelTitle: "取消销售订单",
      cancelDescription:
        "取消销售订单 {number}？关联报价行的履约数量将被释放。已开票订单不能取消。",
      cancelling: "取消中...",
      confirmCancel: "是，取消",
      selectWarehouseTitle: "选择仓库",
      selectWarehouseDescription: "选择该发票扣减库存所使用的仓库。",
      reservedWarehouseTitle: "预留仓库",
      reservedWarehouseDescription: "库存将从确认此销售订单时预留的仓库中扣减。",
      selectConfirmationWarehouseDescription: "选择为此销售订单预留库存的仓库。",
      selectWarehouse: "选择仓库",
      selectLocationOptional: "选择库位（可选）",
      selectWarehouseFirst: "请先选择仓库",
      converting: "转换中...",
      confirming: "确认中...",
      creatingJobOrder: "创建中...",
      createInvoice: "创建发票",
      invoiceCreated: "销售订单已成功转换为发票",
      invoiceCreateFailed: "无法将销售订单转换为发票。请重试。",
      draft: "草稿",
      confirmed: "已确认",
      inProgress: "进行中",
      shipped: "已发货",
      delivered: "已交付",
      invoiced: "已开票",
      cancelled: "已取消",
    },
    frameJobOrdersPage: {
      title: "工单",
      subtitle: "跟踪和管理生产工单请求",
      printJo: "打印工单",
    },
    frameJobOrderDetailsPage: {
      backToJobOrders: "返回工单",
      productionSent: "{code} 已送入生产",
      productionFailed: "无法将工单送入生产",
      requisitionLoadFailed: "无法加载工单申请表，请重试。",
      retryRequisition: "重试",
      materialRequest: {
        title: "生产物料",
        description: "先申请物料，审批时预留库存，仅在发料到生产时扣减库存。",
        warehouse: "发料仓库",
        requested: "申请时间",
        approved: "审批时间",
        issued: "发料时间",
        material: "物料",
        requestQuantity: "申请数量",
        issuedQuantity: "已发数量",
        statusDraft: "草稿",
        statusApproved: "已预留",
        statusIssued: "已发料",
        emptyDescription: "选择为该工单发放物料的仓库。",
        noStockManagedMaterials: "该工单没有待发的库存管理物料。",
        create: "创建物料申请",
        creating: "创建中...",
        approve: "审批并预留",
        approving: "预留中...",
        issue: "发料到生产",
        issuing: "发料中...",
        cancel: "取消申请",
        dialogTitle: "创建生产物料申请",
        dialogDescription: "选择仓库只会记录申请。审批申请时才会检查并预留库存。",
      },
      success: {
        create: "生产物料申请已创建。",
        approve: "生产物料已预留。",
        issue: "物料已发出，库存已扣减。",
        cancel: "生产物料申请已取消。",
      },
      errors: {
        invalid: "请选择有效的物料申请操作。",
        unauthorized: "请重新登录以管理生产物料申请。",
        contextInvalid: "请选择有效的业务单位后重试。",
        permissionDenied: "您没有管理生产物料申请的权限。",
        warehouseRequired: "请选择发放生产物料的仓库。",
        warehouseInvalid: "请选择工单业务单位中的有效仓库。",
        jobNotFound: "该工单已不存在。",
        jobClosed: "无法为已完成或已取消的工单申请物料。",
        activeExists: "该工单已有有效的生产物料申请。",
        noOutstandingMaterials: "所有库存管理物料均已发出。",
        materialUnavailable:
          "某项所需物料已停用、删除或不属于当前公司。请重新启用该物料或更正工单物料后再创建申请。",
        tooLarge: "该工单的物料行过多，无法合并为一张申请。",
        notFound: "请先创建生产物料申请。",
        statusChanged: "物料申请状态已更改。请刷新工单后重试。",
        stockUnavailable: "所选仓库未储存一项或多项所需物料。",
        insufficientStock: "所选仓库的可用库存不足。",
        reservationMissing: "物料预留不完整。请取消并重新创建申请。",
        failed: "无法更新生产物料申请。",
      },
    },
    salesOrderForm: {
      customerRequired: "客户为必填项",
      orderDateRequired: "订单日期为必填项",
      expectedDeliveryDateRequired: "预计交付日期为必填项",
      addLineItemRequired: "请至少添加一个行项目",
      createdSuccess: "销售订单已成功创建。",
      updatedSuccess: "销售订单已成功更新。",
      saveFailed: "无法保存销售订单，请重试。",
      saveValidationFailed: "请检查订单日期及物料详情，包括数量和框架尺寸选择，然后重试。",
      saveForbidden: "您没有权限保存此销售订单。",
      saveNotFound: "找不到此销售订单。",
      saveNotEditable: "只能编辑草稿状态的销售订单。",
      saveCustomerInvalid: "请选择有效客户后重试。",
      saveQuotationLineInvalid: "所选报价单行已不可用。请移除后重新选择。",
      saveQuotationFrameInvalid: "所选画框尺寸已不属于此报价单行。请重新选择该行。",
      saveFrameSourceRequired: "画框配置只能从已接受的报价单添加。",
      saveFrameSizeInvalid: "请检查画框尺寸后重试。",
      saveFrameQuantityExceedsRemaining: "某个画框尺寸的数量超过报价单剩余数量。",
      saveFrameQuantityMismatch: "各画框尺寸的数量合计必须等于行数量。",
      back: "返回",
      editTitle: "编辑销售订单",
      createTitle: "创建新销售订单",
      editDescription: "更新销售订单详情和行项目。",
      createDescription: "填写销售订单详情并添加行项目。",
      generalTab: "常规",
      lineItemsTab: "行项目（{count}）",
      shippingTab: "收货",
      termsTab: "条款和备注",
      customer: "客户",
      searchCustomer: "搜索客户...",
      customerSearchPlaceholder: "按编码或名称搜索...",
      noCustomerFound: "未找到客户。",
      orderDate: "订单日期",
      expectedDelivery: "预计交付",
      lineItemsTitle: "行项目",
      lineItemsDescription: "管理订单中的商品或服务",
      addItem: "添加项目",
      addFromQuotation: "从报价单添加",
      addInventoryItem: "添加库存项目",
      fromQuotation: "来自报价单 {quotationNumber}",
      quotationPickerTitle: "从客户报价单添加",
      quotationPickerDescription: "选择此客户已接受或部分下单的报价单行。",
      quotationPickerSearch: "搜索报价单号、项目编码或项目名称...",
      quotationPickerEmpty: "未找到可用的报价单行。",
      previous: "上一页",
      pageNumber: "第 {page} 页",
      next: "下一页",
      noItems: "尚未添加项目。",
      noItemsDescription: "点击“添加项目”开始。",
      inventoryWarning: "请求数量超过可用库存。仍可创建该订单。",
      qty: "数量",
      unit: "单位",
      price: "销售价",
      discountPct: "折扣 %",
      taxPct: "税率 %",
      totals: "合计",
      subtotal: "小计",
      discount: "折扣",
      tax: "税额",
      total: "总计",
      address: "地址",
      addressPlaceholder: "街道地址",
      city: "城市",
      cityPlaceholder: "城市",
      stateProvince: "州/省",
      statePlaceholder: "州/省",
      postalCode: "邮政编码",
      postalCodePlaceholder: "邮政编码",
      country: "国家",
      countryPlaceholder: "国家",
      paymentTerms: "付款条款",
      internalNotes: "内部备注",
      saving: "保存中...",
      updateOrder: "更新订单",
      createOrder: "创建订单",
    },
    salesOrderLineItemDialog: {
      quotationPricingUnavailable: "无法读取原报价单价格。请重新加载订单后重试。",
      itemRequired: "请选择项目。",
      uomRequired: "请选择计量单位。",
      quantityRequired: "数量必须大于零。",
      unitPriceRequired: "单价不能为负数。",
      sizeQuantityExceedsRemaining: "一个或多个尺寸的数量超过报价单剩余数量。",
      quantityExceedsRemaining: "数量超过报价单剩余数量。",
      quotationTitle: "设置订单数量",
      quotationDescription: "报价单详情为只读，仅输入本次订购数量。",
      editTitle: "编辑行项目",
      createTitle: "添加库存项目",
      editDescription: "更新此库存行项目。",
      createDescription: "选择库存项目并输入订单详情。",
      searchItem: "搜索项目...",
      itemSearchPlaceholder: "按编码或名称搜索...",
      noItemFound: "未找到项目。",
      description: "描述",
      orderQuantity: "订购数量",
      quantity: "数量",
      unit: "单位",
      inventoryWarning: "请求 {requested} {uom}；当前仅有 {available} {uom}。",
      pricingTier: "价格层级",
      selectPricingTier: "选择价格层级",
      unitPrice: "单价",
      lineTotal: "行总计",
      discountRate: "折扣 %",
      taxRate: "税率 %",
      updateItem: "更新项目",
      addItem: "添加项目",
      fromQuotation: "来自报价单",
      sizeColumn: "尺寸",
      quotedRemainingColumn: "报价 / 剩余",
      orderQuantityColumn: "订购数量",
      amountColumn: "金额",
      quotedOverRemaining: "{quoted} / {remaining}",
      framesOrdered: "订购画框数",
      subtotal: "小计",
      discountFigure: "折扣",
      taxFigure: "税额",
      remainingOnQuotation: "报价单剩余：{remaining}",
      componentCount: "{count, plural, other {# 个组件}}",
    },
    salesOrderViewDialog: {
      title: "销售订单详情",
      description: "订单号 #{number}",
      customerInformation: "客户信息",
      name: "名称",
      email: "电子邮箱",
      quotation: "报价单",
      orderDetails: "订单详情",
      orderDate: "订单日期",
      expectedDelivery: "预计交付",
      deliveryAddress: "送货地址",
      lineItems: "行项目",
      itemDescription: "描述",
      production: "生产",
      notRequired: "不需要",
      quantity: "数量",
      fulfilled: "已履约",
      unit: "单位",
      unitPrice: "销售价",
      discount: "折扣",
      tax: "税额",
      total: "总计",
      subtotal: "小计",
      totalAmount: "总金额",
      paymentSummary: "付款汇总",
      totalInvoiced: "已开票总额",
      totalPaid: "已支付总额",
      balanceDue: "应付余额",
      payments: "付款（{count}）",
      invoiceTotalSummary: "总额：{total} | 已付：{paid} | 待付：{due}",
      ref: "参考",
      termsConditions: "条款和条件",
      notes: "备注",
      generatingPdf: "正在生成 PDF...",
      downloadPdf: "下载 PDF",
      preparingPrint: "准备打印中...",
      printOrder: "打印订单",
      draft: "草稿",
      confirmed: "已确认",
      inProgress: "进行中",
      shipped: "已发货",
      delivered: "已交付",
      invoiced: "已开票",
      cancelled: "已取消",
      sent: "已发送",
      partiallyPaid: "部分支付",
      paid: "已支付",
      overdue: "逾期",
    },
    quotationsPage: {
      title: "报价单",
      subtitle: "创建和管理销售报价单",
      createQuotation: "创建报价单",
      searchPlaceholder: "搜索报价单...",
      quotationNumber: "报价单号",
      date: "日期",
      validUntil: "有效期至",
      amount: "金额",
      loadError: "加载报价单失败。请重试。",
      empty: "未找到报价单。创建第一张报价单以开始使用。",
      expiringSoon: "即将到期",
      itemsCount: "{count} 个项目",
      createSalesOrder: "创建销售订单",
      changeStatus: "更改状态",
      markAsSent: "标记为已发送",
      markAsAccepted: "标记为已接受",
      markAsRejected: "标记为已拒绝",
      convertToOrder: "转换为订单",
      converted: "已转换",
      convertTitle: "将报价单转换为销售订单",
      convertDescription: "是否将报价单 {number} 的所有项目转换为一张销售订单草稿？",
      convertWillLabel: "此操作将：",
      convertBulletCreateOrder: "为同一客户创建一张销售订单草稿",
      convertBulletCopyItems: "复制所有行项目及每个已报价的画框尺寸",
      convertBulletStatus: "将报价单状态更新为“已下单”",
      convertBulletLink: "保留报价价格、折扣、税额及来源关联",
      convertDraftHint: "确认销售订单前，您仍可检查该草稿。",
      converting: "转换中...",
      convertAction: "转换为销售订单",
      convertSuccess: "已从报价单创建销售订单 {number}。",
      convertNotFound: "该报价单已不可用。",
      convertNotAccepted: "只有已接受的报价单可以转换。",
      convertAlreadyOrdered: "此报价单已有部分下单。请使用“创建销售订单”选择剩余数量。",
      convertWrongBusinessUnit: "请切换到该报价单所属业务单位后重试。",
      convertChanged: "报价单已发生变更。请检查后重试。",
      convertForbidden: "您没有创建销售订单的权限。",
      convertFailed: "无法转换报价单。请重试。",
      draft: "草稿",
      sent: "已发送",
      accepted: "已接受",
      partiallyOrdered: "部分下单",
      rejected: "已拒绝",
      expired: "已过期",
      ordered: "已下单",
    },
    quotationForm: {
      frameServiceItemMissing: "缺少「裁切拼接／装裱」参考项目，请先建立后再报价。",
      chopJoinLine: "裁切拼接",
      framingLine: "装裱",
      customerRequired: "客户为必填项",
      quotationDateRequired: "报价日期为必填项",
      validUntilRequired: "有效期至日期为必填项",
      addLineItemRequired: "请至少添加一个行项目",
      editTitle: "编辑报价单",
      createTitle: "创建新报价单",
      editDescription: "更新报价单详情和行项目。",
      createDescription: "填写报价单详情并添加行项目。",
      loadError: "无法加载报价单。",
      notEditable: "只能编辑草稿或已发送的报价单。",
      updated: "报价单更新成功。",
      updatedAndReturnedToDraft: "报价单已更新并恢复为草稿。",
      created: "报价单创建成功。",
      saveError: "无法保存报价单。",
      generalTab: "常规",
      lineItemsTab: "行项目（{count}）",
      termsTab: "条款和备注",
      customer: "客户",
      selectCustomer: "选择客户",
      quotationDate: "报价日期",
      validUntil: "有效期至",
      dateReceived: "收件日期",
      dueDate: "交件日期",
      paymentTerms: "付款条件",
      paymentTerm: {
        cash: "现金",
        due_on_receipt: "收货即付",
        net_30: "30天账期",
        net_60: "60天账期",
        net_90: "90天账期",
        cod: "货到付款",
      },
      lineItemsTitle: "行项目",
      lineItemsDescription: "管理此报价单中的商品或服务",
      lineTypeRawMaterial: "原材料",
      lineTypeRawMaterialHint: "直接销售库存——物料、数量、价格。",
      lineTypeChopJoin: "切割拼装",
      lineTypeChopJoinHint: "按部件计费——每种材料单独列行。",
      lineTypeFraming: "整框",
      lineTypeFramingHint: "按成品画框计费——部件不单独显示。",
      addItem: "添加项目",
      noItems: "尚未添加项目。",
      noItemsDescription: "点击“添加项目”开始。",
      qty: "数量",
      unit: "单位",
      price: "销售价",
      discountPct: "折扣",
      taxPct: "税率 %",
      totals: "合计",
      subtotal: "小计",
      discount: "折扣",
      tax: "税额",
      total: "总计",
      termsConditions: "条款和条件",
      internalNotes: "内部备注",
      saving: "保存中...",
      updateQuotation: "更新报价单",
      createQuotation: "创建报价单",
    },
    quotationLineItemDialog: {
      basicInformation: "基本信息",
      pricingAndTotals: "价格与合计",
      orderSummary: "订单汇总",
      itemRequired: "项目为必填项",
      quantityRequired: "数量必须大于 0",
      unitPriceRequired: "销售价不能为负数",
      uomRequired: "计量单位为必填项",
      editTitle: "编辑行项目",
      createTitle: "添加行项目",
      editDescription: "更新行项目详情。",
      createDescription: "填写新行项目的详细信息。",
      item: "项目",
      searchItem: "搜索项目...",
      itemSearchPlaceholder: "按编码或名称搜索...",
      noItemFound: "未找到项目。",
      inventoryWarning: "请求数量 {requested} 超过可用库存 {available} {uom}。仍可保存该行项目。",
      description: "描述",
      quantity: "数量",
      pricingTier: "销售价",
      selectPricingTier: "选择销售价",
      unitPrice: "销售价",
      discountRate: "折扣 %",
      taxRate: "税率 %",
      subtotal: "小计",
      discount: "折扣",
      tax: "税额",
      lineTotal: "行总计",
      updateItem: "更新项目",
      addItem: "添加项目",
    },
    frameJobOrderToasts: {
      created: "工单创建成功",
      createFailed: "无法创建工单。请重试。",
      createdMultiple: "已创建 {count} 张工单：{codes}",
      framing: "装裱",
      chopJoin: "裁切拼接",
    },
    frameComponentsDialog: {
      sectionTitle: {
        matting: "卡纸",
        glazing: "玻璃",
        backing: "背板与配件",
      },
      backingType: {
        mdf: "中密度板",
        plywood: "夹板",
        sintra: "雪弗板",
        foam: "泡沫板",
      },
      board: "板材",
      fittingHardware: "装配配件",
      glazingType: {
        clear: "配玻璃",
        double: "配双层玻璃",
        acrylic: "配亚克力",
        non_glare: "配防眩玻璃",
        octagon: "配八角玻璃",
      },
      sheetsFixed: "仅双层玻璃使用多于一片。",
      thickness: "厚度",
      title: "画框组件",
      subtitle: "画芯 {length}″ × {width}″ · {count} 次裁切",
      backingAndFitting: "背板与配件",
      applyToFrame: "应用到画框",
      topOpening: "顶层开口",
      mattingAmount: "卡纸金额",
      glazingAmount: "玻璃金额",
      backingAndFittingAmount: "背板与配件金额",
      allBoardsClear: "所有板材均在尺寸范围内。",
    },
    quotationAcceptance: {
      title: "记录客户确认",
      lede: "确认 {number} 后即开始投入材料与工时，因此需记录由谁确认以及通过何种方式。",
      thisQuotation: "此报价单",
      acceptedBy: "确认人",
      acceptedByPlaceholder: "同意此报价的人员姓名",
      channel: "确认渠道",
      channelPlaceholder: "请选择渠道",
      channels: {
        messenger: "Messenger",
        viber: "Viber",
        sms: "短信",
        email: "电子邮件",
        phone: "电话",
        in_person: "当面",
        other: "其他",
      },
      waiver: "已签署的确认书",
      waiverHint:
        "已签署文件的照片、对方消息的截图，或两者皆可。支持 JPEG、PNG、WebP 或 PDF，单个不超过 10MB。",
      addFiles: "添加附件",
      uploading: "上传中…",
      removeFile: "移除 {name}",
      tooLarge: "{name} 超过 10MB。",
      uploadFailed: "上传失败，请重试。",
      cancel: "取消",
      confirm: "确认接受",
      confirming: "确认中…",
    },
    frameSizesDialog: {
      sizes: "尺寸",
      addSize: "新增尺寸",
      noSizes: "尚无尺寸，请新增第一个画框",
      ghostDimensions: "—″ × —″",
      configureSize: "配置此尺寸",
      removeSize: "移除此尺寸",
      lineTotal: "行合计",
      discountAmount: "折扣金额",
      beforeDiscount: "折扣前",
      sizeCount: "此行共 {count} 个尺寸",
      previewPending: "新增尺寸后即会显示预览与工单申请表。",
    },
    frameAttachments: {
      title: "附件",
      lede: "此尺寸的参考文件——画作照片、画框草图。这些不计入费用。",
      empty: "尚无文件。",
      addFiles: "新增文件",
      uploading: "上传中…",
      accepted: "JPG、PNG、WebP 或 PDF，每个最大 10 MB。",
      remove: "移除此文件",
      download: "下载",
      previewFile: "预览 {name}",
      close: "关闭",
      cancel: "取消",
      apply: "完成",
      tooLarge: "该文件超过 10 MB。",
      uploadFailed: "无法上传该文件，请重试。",
      previewUnavailable: "无法预览。",
      cannotEmbed: "此文件无法在此显示，请使用下载打开。",
      position: "第 {current} 个，共 {total} 个",
      rowLabel: "附件",
      rowEmpty: "无",
      rowCount: "{count} 个文件",
      configure: "管理附件",
    },
    framingDocuments: {
      artworkSize: "画芯",
      matSize: "卡纸裁切",
      generatedDocument: "生成的文件",
      live: "实时",
      requisition: "工单申请表",
      cutList: "裁切清单",
      instructions: "补充说明",
      itemsReceived: "收到物品",
      itemsReceivedHeading: "客户交来物品",
      wholeJob: "整单",
      itemsReceivedHint: "自由文本。交件时凭此核对归还给客户的物品。",
      attachments: "附件",
      requisitionTitle: "裁切拼接 / 工单申请表",
      shopLine: "玻璃、相框与线条",
      customer: "客户：",
      address: "地址：",
      noAddress: "无地址记录",
      autoGenerated: "自动生成",
      print: "打印",
      printing: "正在准备打印…",
      downloadPdf: "下载 PDF",
      preparing: "正在准备…",
      popupBlocked: "请允许本站弹出窗口以进行打印。",
      documentActionFailed: "无法生成文档，请重试。",
      transactionNo: "交易编号",
      actualQty: "实际数量",
      qty: "数量",
      unit: "单位",
      articleDescription: "项目 / 说明",
      totalCuts: "裁切总数",
      totalSales: "销售总额",
      preparedBy: "制单人",
      receivedBy: "接收人 / 日期",
      cutListTitle: "生产裁切清单",
      material: "物料",
      spec: "规格",
      perCut: "每次裁切",
      total: "合计",
      allClear: "所有物料均在板材尺寸范围内。",
    },
    quotationViewDialog: {
      title: "报价单详情",
      description: "报价单号 #{number}",
      previewTitle: "报价单预览",
      previewDescription: "打印或下载前请检查报价单 {number}。",
      previewUnavailable: "报价单预览暂不可用。",
      previewFrameTitle: "报价单 {number}",
      customerInformation: "客户信息",
      name: "名称",
      email: "电子邮箱",
      salesOrder: "销售订单",
      quotationDetails: "报价单详情",
      quotationDate: "报价日期",
      validUntil: "有效期至",
      paymentTerms: "付款条款",
      acceptedBy: "确认人",
      billingAddress: "账单地址",
      lineItems: "行项目",
      item: "物品",
      qty: "数量",
      descriptionColumn: "说明",
      quantity: "数量",
      fulfilled: "已履约",
      unit: "单位",
      unitPrice: "销售价",
      discountRate: "折扣",
      amount: "金额",
      discount: "折扣",
      tax: "税额",
      total: "总计",
      subtotal: "小计",
      totalAmount: "总金额",
      termsConditions: "条款和条件",
      notes: "备注",
      printPreview: "打印预览",
      edit: "编辑",
      close: "关闭",
      draft: "草稿",
      sent: "已发送",
      accepted: "已接受",
      partiallyOrdered: "部分下单",
      rejected: "已拒绝",
      expired: "已过期",
      ordered: "已下单",
      lineDetails: "行项目详情",
      showLineDetails: "展开行项目详情",
      hideLineDetails: "收起行项目详情",
      noLineItems: "尚未记录报价单行项目。",
    },
    invoicesPage: {
      title: "发票",
      subtitle: "创建和管理销售发票",
      createInvoice: "创建发票",
      searchPlaceholder: "搜索发票...",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      invoiceNumber: "发票号",
      customer: "客户",
      invoiceDate: "发票日期",
      dueDate: "到期日",
      amount: "金额",
      paid: "已付款",
      due: "待付款",
      status: "状态",
      actions: "操作",
      loadError: "加载发票失败。请重试。",
      empty: "未找到发票。创建第一张发票以开始使用。",
      fromSalesOrder: "来自 {number}",
      overdue: "逾期",
      itemsCount: "{count} 个项目",
      view: "查看",
      printInvoice: "打印发票",
      edit: "编辑",
      sendToCustomer: "发送给客户",
      deleteInvoice: "删除发票",
      recordPayment: "记录付款",
      cancelInvoice: "取消发票",
      sendTitle: "发送发票给客户",
      sendDescription: "确定要将发票 {invoiceNumber} 发送给 {customerName} 吗？",
      sendDescriptionBody: "这将把发票状态更新为“已发送”，客户将能够查看并支付该发票。",
      sending: "发送中...",
      sendAction: "发送发票",
      cancel: "取消",
      cancelTitle: "取消发票",
      cancelDescription:
        "确定要取消发票 {invoiceNumber} 吗？这将把发票标记为已取消，之后不能再发送或付款。此操作无法撤销。",
      cancelling: "取消中...",
      cancelAction: "取消发票",
      deleteTitle: "删除草稿发票",
      deleteDescription: "确定要删除发票 {invoiceNumber} 吗？这将永久删除草稿发票及其所有行项目。",
      deleteLinkedSalesOrderNotice: "关联的销售订单将恢复为“已确认”状态，以便再次转换为新发票。",
      deleting: "删除中...",
      deleteAction: "删除发票",
      draft: "草稿",
      sent: "已发送",
      paidStatus: "已付款",
      partiallyPaid: "部分付款",
      overdueStatus: "逾期",
      cancelledStatus: "已取消",
      sendSuccess: "发票发送成功",
      sendError: "发送发票失败",
      cancelSuccess: "发票已取消",
      cancelError: "取消发票失败",
      deleteSuccess: "发票删除成功",
      deleteError: "删除发票失败",
    },
    invoiceForm: {
      customerRequired: "客户为必填项",
      invoiceDateRequired: "发票日期为必填项",
      dueDateRequired: "到期日为必填项",
      dueDateAfterInvoiceDate: "到期日必须晚于或等于发票日期",
      addLineItemRequired: "请至少添加一个行项目",
      missingCustomerDetails: "未找到所选客户详情。",
      editTitle: "编辑发票",
      createTitle: "创建新发票",
      editDescription: "更新发票详情和行项目。",
      createDescription: "填写发票详情并添加行项目。",
      generalTab: "常规",
      lineItemsTab: "行项目（{count}）",
      termsTab: "条款和备注",
      customer: "客户",
      selectCustomer: "选择客户",
      warehouseOptional: "仓库（可选）",
      selectWarehouse: "选择仓库（用于库存校验）",
      none: "无",
      warehouseHelp: "选择仓库以在发送时校验并扣减库存",
      location: "库位",
      selectLocation: "选择库位（可选）",
      selectWarehouseFirst: "请先选择仓库",
      invoiceDate: "发票日期",
      dueDate: "到期日",
      lineItemsTitle: "行项目",
      lineItemsDescription: "管理此发票中的产品或服务",
      addItem: "添加项目",
      noItems: "尚未添加项目。",
      noItemsDescription: "点击“添加项目”开始。",
      item: "项目",
      qty: "数量",
      unit: "单位",
      price: "销售价",
      actions: "操作",
      discountPct: "折扣 %",
      taxPct: "税率 %",
      totals: "合计",
      subtotal: "小计",
      discount: "折扣",
      tax: "税额",
      total: "总计",
      termsConditions: "条款和条件",
      internalNotes: "内部备注",
      cancel: "取消",
      saving: "保存中...",
      updateInvoice: "更新发票",
      createInvoice: "创建发票",
      createSuccess: "发票创建成功",
      createError: "创建发票失败",
      updateSuccess: "发票更新成功",
      updateError: "更新发票失败",
    },
    invoiceLineItemDialog: {
      itemRequired: "项目为必填项",
      itemCodeRequired: "项目编码为必填项",
      itemNameRequired: "项目名称为必填项",
      quantityRequired: "数量必须大于 0",
      unitPriceRequired: "销售价不能为负数",
      discountMin: "折扣不能为负数",
      discountMax: "折扣不能超过 100%",
      taxMin: "税率不能为负数",
      taxMax: "税率不能超过 100%",
      uomRequired: "计量单位为必填项",
      editTitle: "编辑行项目",
      createTitle: "添加行项目",
      editDescription: "更新行项目详情。",
      createDescription: "填写新行项目的详细信息。",
      item: "项目",
      selectItem: "选择项目",
      description: "描述",
      quantity: "数量",
      pricingTier: "销售价",
      selectPricingTier: "选择销售价",
      unitPrice: "销售价",
      discountRate: "折扣 %",
      taxRate: "税率 %",
      subtotal: "小计",
      discount: "折扣",
      tax: "税额",
      lineTotal: "行总计",
      cancel: "取消",
      updateItem: "更新项目",
      addItem: "添加项目",
    },
    invoiceViewDialog: {
      title: "发票详情",
      description: "发票号 #{number}",
      customerInformation: "客户信息",
      name: "名称",
      email: "电子邮箱",
      salesOrder: "销售订单",
      invoiceDetails: "发票详情",
      invoiceDate: "发票日期",
      dueDate: "到期日",
      warehouse: "仓库",
      location: "库位",
      paymentTerms: "付款条款",
      defaultPaymentTerms: "月结 30 天",
      billingAddress: "账单地址",
      lineItems: "行项目",
      itemDescription: "描述",
      lineDetailsLoading: "正在加载发票行详情...",
      lineDetailsLoadError: "无法加载发票行详情。",
      retry: "重试",
      quantity: "数量",
      unit: "单位",
      unitPrice: "销售价",
      discount: "折扣",
      tax: "税额",
      total: "总计",
      subtotal: "小计",
      totalAmount: "总金额",
      amountPaid: "已付款金额",
      amountDue: "待付款金额",
      paymentHistory: "付款记录（{count}）",
      date: "日期",
      paymentNumber: "付款号",
      method: "方式",
      balanceRemaining: "剩余余额",
      reference: "参考号：{value}",
      termsConditions: "条款和条件",
      notes: "备注",
      generatingPdf: "正在生成 PDF...",
      downloadPdf: "下载 PDF",
      preparingPrint: "正在准备打印...",
      printInvoice: "打印发票",
      notAvailable: "无",
      draft: "草稿",
      sent: "已发送",
      paidStatus: "已付款",
      partiallyPaid: "部分付款",
      overdue: "逾期",
      cancelled: "已取消",
    },
    recordPaymentDialog: {
      invoiceIdRequired: "发票 ID 为必填项",
      amountRequired: "金额必须大于 0",
      paymentDateRequired: "付款日期为必填项",
      paymentMethodRequired: "付款方式为必填项",
      title: "记录付款",
      description: "为发票 {invoiceNumber} 记录付款",
      totalAmount: "总金额",
      amountPaid: "已付款金额",
      amountDue: "待付款金额",
      paymentAmount: "付款金额",
      paymentDate: "付款日期",
      paymentMethod: "付款方式",
      selectPaymentMethod: "选择付款方式",
      bankTransfer: "银行转账",
      check: "支票",
      cash: "现金",
      creditCard: "信用卡",
      wireTransfer: "电汇",
      other: "其他",
      referenceNumber: "参考号",
      referencePlaceholder: "支票号、交易编号等",
      notes: "备注",
      notesPlaceholder: "附加付款说明...",
      cancel: "取消",
      recording: "记录中...",
      recordPayment: "记录付款",
      recordSuccess: "付款记录成功",
      recordError: "记录付款失败",
    },
    posPage: {
      title: "收银台",
      subtitle: "为散客提供快速结账",
      warehouseRequired: "请先选择仓库，再添加商品或完成销售。",
      searchAndAddItems: "搜索并添加商品...",
      searchItems: "搜索商品...",
      noItemsFound: "未找到商品。",
      outOfStock: "缺货",
      lowStock: "低库存",
      stockLabel: "库存：{count}",
      clear: "清空",
      itemNumber: "#",
      item: "商品",
      unit: "单位",
      pricingTier: "销售价",
      selectPricingTier: "选择销售价",
      price: "销售价",
      qty: "数量",
      discount: "折扣",
      total: "总计",
      noItemsInCart: "购物车中没有商品。",
      noItemsInCartDescription: "搜索并添加商品以开始。",
      customer: "客户",
      walkInCustomer: "散客",
      searchPlaceholder: "按客户编码或名称搜索...",
      noCustomersFound: "未找到客户",
      billSummary: "账单汇总",
      items: "商品数",
      subtotal: "小计",
      vat: "增值税 (含 12%)",
      proceedToPayment: "前往付款",
      paymentMethod: "付款方式",
      cash: "现金",
      card: "银行卡",
      gcash: "GCash",
      maya: "Maya",
      amountReceived: "实收金额",
      change: "找零",
      cancel: "取消",
      completeSale: "完成销售",
      transactionSuccess: "交易完成成功",
      transactionError: "完成交易失败",
      outOfStockError: "{name} 已缺货",
      outOfStockDescription: "无法添加库存为零或负数的商品",
      insufficientStockError: "{name} 库存不足",
      insufficientStockDescription: "仅剩 {available} 件。购物车中当前数量：{current}",
      checkoutStockError: "无法完成结账 - 库存不足",
    },
    posTransactionsPage: {
      title: "POS 交易",
      subtitle: "查看和管理收银交易",
      totalTransactions: "交易总数",
      completed: "已完成",
      voided: "已作废",
      totalSales: "销售总额",
      searchPlaceholder: "按交易号、客户或收银员搜索（至少 3 个字符）",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      allCashiers: "所有收银员",
      clearFilters: "清除筛选",
      transactionNumber: "交易号",
      dateTime: "日期和时间",
      customer: "客户",
      cashier: "收银员",
      items: "商品",
      amount: "金额",
      status: "状态",
      actions: "操作",
      loading: "正在加载交易...",
      emptyFiltered: "没有符合筛选条件的交易",
      empty: "暂无交易",
      walkInCustomer: "散客",
      itemsCount: "{count} 件商品",
      print: "打印",
      moreActions: "更多操作",
      printReceipt: "打印小票",
      voidTransaction: "作废交易",
      adminPinTitle: "需要管理员验证",
      adminPinDescription: "请输入管理员 PIN 以作废此交易。",
      cancel: "取消",
      voidTitle: "作废交易",
      voidDescription: "确定要作废交易 {transactionNumber} 吗？此操作无法撤销。",
      voidAction: "作废交易",
      voidSuccess: "交易作废成功",
      voidError: "作废交易失败",
      completedStatus: "已完成",
      voidedStatus: "已作废",
    },
    adminPinDialog: {
      defaultTitle: "需要管理员验证",
      defaultDescription: "请输入管理员 PIN 以继续此操作。",
      pinRequired: "请输入 PIN",
      invalidPin: "PIN 无效。请重试。",
      verifyFailed: "验证失败。请重试。",
      pinLabel: "管理员 PIN",
      pinPlaceholder: "输入 PIN",
      cancel: "取消",
      verifying: "验证中...",
      verify: "验证",
    },
    receiptPanel: {
      title: "小票",
      print: "打印",
      download: "下载",
      generating: "正在生成小票...",
      failed: "生成小票失败",
      previewTitle: "小票预览",
    },
    posTransactionDetailsDialog: {
      title: "交易详情",
      transactionInformation: "交易信息",
      customerInformation: "客户信息",
      printReceipt: "打印小票",
      transactionNumber: "交易号",
      dateTime: "日期和时间",
      cashier: "收银员",
      customer: "客户",
      walkInCustomer: "散客",
      status: "状态",
      items: "商品",
      item: "商品",
      quantity: "数量",
      unitPrice: "单价",
      discount: "折扣",
      total: "总计",
      subtotal: "小计",
      tax: "税额 (含 {rate}%)",
      totalAmount: "总金额",
      payment: "付款",
      amountPaid: "已付金额",
      change: "找零",
      notes: "备注",
      completed: "已完成",
      voided: "已作废",
      notAvailable: "-",
      close: "关闭",
    },
    itemsPage: {
      refreshing: "正在刷新物料...",
      title: "库存主数据",
      subtitle: "管理具有实时库存数量的商品",
      export: "导出",
      exportCsv: "导出 CSV",
      exportXlsx: "导出 XLSX",
      exportPdf: "导出 PDF",
      createItem: "创建商品",
      totalItems: "商品总数",
      totalItemsDescription: "库存中的商品",
      totalAvailableValue: "可用库存总值",
      totalAvailableValueDescription: "当前可销售库存",
      lowStock: "低库存",
      lowStockDescription: "需要补货",
      outOfStock: "缺货",
      outOfStockDescription: "没有可用库存",
      searchPlaceholder: "按商品编码、供应商编码或名称搜索...",
      categoryPlaceholder: "分类",
      allCategories: "所有分类",
      image: "图片",
      itemCode: "商品编码",
      supplierCode: "供应商编码",
      itemName: "商品名称",
      category: "分类",
      uom: "计量单位",
      onHand: "现有库存",
      allocated: "已分配",
      putawayQty: "待上架数量",
      inTransitCompany: "在途数量",
      openInTransit: "查看{item}的在途装载单（{quantity}）",
      inTransitScope:
        "统计公司所有业务单位中标记为在途的供应商装载单，不受仓库筛选限制。装载单标记为已到达后，其数量将从在途总量中扣除。",
      buInventory: "全部库存",
      available: "可用数量",
      normal: "正常",
      overstock: "超储",
      inactive: "已停用",
      unknown: "未知",
      purchasePrice: "采购价",
      listPrice: "标价",
      errorLoadingTitle: "加载商品失败",
      unauthorizedMessage: "请登录后查看库存商品。",
      loadErrorMessage: "无法加载库存数据。请重试。",
      retry: "重试",
      empty: "未找到商品。创建第一个商品以开始使用。",
      filteredEmpty: "没有符合当前筛选条件的商品。",
      activateTitle: "启用商品",
      activateDescription: "确定要启用“{name}”吗？其库存和交易记录将保留。",
      activateSuccess: "商品启用成功",
      deactivateTitle: "停用商品",
      deactivateDescription:
        "确定要停用“{name}”吗？其库存和交易记录将保留，您可以在库存主数据中重新启用该商品。",
      deactivateSuccess: "商品停用成功",
      savingActivation: "正在更新状态…",
      activationInvalidRequest: "无法应用此状态更改。请刷新页面后重试。",
      activationUnauthorized: "请重新登录后再更改商品状态。",
      activationForbidden: "请联系管理员获取库存商品的编辑权限。",
      activationNotFound: "此商品已不可用。请刷新商品列表后重试。",
      activationFailed: "无法更新商品状态。请重试。",
      noDataToExport: "没有可导出的数据",
      exportSuccess: "库存导出成功",
      exporting: "正在导出...",
      exportError: "导出库存失败",
      exportTooLarge: "导出数据过大。请缩小筛选条件后重试。",
      editAriaLabel: "编辑",
      moreActions: "更多",
      filters: "筛选",
      warehouse: "仓库",
      clearAllFilters: "全部清除",
    },
    itemQuantityComposition: {
      openOnHand: "查看{item}的现有库存明细：{quantity}",
      openAvailable: "查看{item}的可用数量明细：{quantity}",
      onHandTitle: "现有库存明细",
      availableTitle: "可用数量明细",
      totalOnHand: "现有库存合计",
      totalAvailable: "可用数量合计",
      reconciliation: "现有 {onHand} − 预留 {reserved} = 可用 {available}",
      reconciliationWithPutaway:
        "现有 {onHand} − 预留 {reserved} − 待上架 {putaway} = 可用 {available}",
      locationOrBatch: "库位 / 批次",
      warehouseTotal: "合计",
      locationSubtotal: "小计",
      qty: "数量",
      qtyWithUnit: "数量（{unit}）",
      receivedDate: "收货日期",
      expirationDate: "到期日期",
      unassignedLocation: "未分配库位",
      unnamedLocation: "未命名库位",
      pendingPutaway: "待上架",
      pendingPutawayHint: "已收货，尚未上架。",
      warehouseReservation: "仓库预留数量调整",
      warehouseReservationHint: "仓库级预留，尚未分配到批次。",
      reservedOnRow: "预留 {quantity}",
      expired: "已过期",
      expiresToday: "今天到期",
      expiresInDays: "剩余 {count} 天",
      receivedOn: "收货 {date}",
      expiresOn: "到期 {date}",
      subtotalsNote: "小计包含其他页面的行。",
      noBatch: "无批次",
      empty: "此数量没有库存明细。",
      loadError: "无法加载数量明细。请重试。",
      balanceMismatch:
        "仓库库存与批次库存不一致。请重试。如果问题仍然存在，请让库存管理员核对此商品的库存。",
    },
    stockInTransitPage: {
      title: "在途库存",
      subtitle: "正在运往公司各业务单元的供应商货物。",
      summaryLabel: "在途库存汇总",
      itemCount: "{count} 个商品",
      loadListCount: "{count} 张装载单",
      lateLoadListCount: "{count} 张延迟",
      itemListLabel: "在途商品",
      itemSearchLabel: "按商品、装载单、供应商或目的地搜索",
      itemSearchPlaceholder: "搜索商品、装载单、供应商…",
      loadMore: "加载更多",
      loadingMore: "加载中…",
      selectedItemDetails: "所选商品的运输批次",
      inTransitOnLoadLists: "{quantity}，在途于 {count} 张装载单",
      inTransitLoadListCount: "在途于 {count} 张装载单",
      baseUnits: "基本单位",
      quantityWithUnit: "{quantity} {unit}",
      unitWithConversion: "{unit}（{quantityPerUnit}）",
      baseQuantityInParentheses: "（{quantity}）",
      arrivalMix: "到货分布",
      late: "延迟",
      next7Days: "未来 7 天",
      days8To14: "8–14 天",
      later: "更晚",
      noEta: "无预计到达日期",
      arrivalTimeline: "到货时间线",
      notScheduled: "未排期",
      daysLate: "延迟 {count} 天",
      today: "今天",
      inDays: "{count} 天后",
      nextArrival: "{date} · {relative}",
      containerCount: "{count} 个集装箱",
      shipmentCount: "{count} 个运输批次",
      sameDateShipments: "{date} 到达 {count} 个运输批次",
      destinationQuantity: "{destination} {quantity}",
      supplierToDestination: "{supplier} 运往 {destination}",
      shipmentDetails: "{container} · {liner}",
      noContainer: "无集装箱",
      noLiner: "无船公司",
      notAvailable: "--",
      emptyTitle: "当前没有在途库存",
      emptyDescription: "装载单标记为运输中后会显示在此处。",
      noMatchingItems: "没有匹配的在途商品",
      tryAnotherItemSearch: "请尝试其他商品、装载单、供应商或目的地。",
      loadErrorTitle: "无法加载在途库存",
      retry: "重试",
    },
    itemLedger: {
      title: "库存台账",
      description: "查看单个仓库的商品库存变动和连续余额。",
      filters: "筛选条件",
      item: "商品",
      warehouse: "仓库",
      startDate: "开始日期",
      endDate: "结束日期",
      movementType: "变动类型",
      allMovements: "所有变动",
      stockIn: "入库",
      stockOut: "出库",
      stockInShort: "入",
      stockOutShort: "出",
      transfer: "调拨",
      adjustment: "调整",
      openingBalance: "期初余额",
      totalIn: "入库总量",
      totalOut: "出库总量",
      closingBalance: "期末余额",
      stockReceived: "已收库存",
      stockIssued: "已发库存",
      currentStock: "当前库存",
      selectWarehouseTitle: "请选择仓库以查看库存台账。",
      selectWarehouseDescription: "每个库存位置的连续余额将分别计算。",
      date: "日期",
      dateAndTime: "日期和时间",
      voucher: "凭证",
      type: "类型",
      transactionQuantity: "交易数量",
      stockEffect: "库存影响",
      internalTransfer: "内部调拨",
      balance: "余额",
      rate: "单价",
      value: "价值",
      loadError: "无法加载库存台账。请重试。",
      emptyTitle: "未找到库存交易。",
      emptyDescription: "没有符合当前筛选条件的库存变动。",
      selectFiltersTitle: "请选择商品和仓库以查看库存台账。",
      selectFiltersDescription: "使用上方筛选条件查看详细的库存变动记录。",
    },
    inventoryReservationsPage: {
      title: "库存预留",
      description: "审计仓库库存承诺及用于履行承诺的批次和货架实物分配。",
      searchLabel: "搜索来源编号或商品",
      searchPlaceholder: "搜索来源编号或商品...",
      warehouseFilter: "仓库",
      allWarehouses: "所有仓库",
      sourceTypeFilter: "来源类型",
      allSourceTypes: "所有来源类型",
      sourceDeliveryNote: "送货单",
      sourceSalesOrder: "销售订单",
      sourceTransformation: "转换单",
      sourceFrameJobOrder: "框架工单",
      statusFilter: "状态",
      allStatuses: "所有状态",
      sortBy: "排序字段",
      sortOrder: "排序方向",
      descending: "降序",
      ascending: "升序",
      source: "来源",
      item: "商品",
      warehouse: "仓库",
      committed: "承诺数量",
      physicallyAllocated: "已分配",
      consumed: "已消耗",
      released: "已释放",
      statusLabel: "状态",
      updated: "更新时间",
      allocationDetails: "实物分配详情",
      showAllocations: "显示实物分配",
      hideAllocations: "隐藏实物分配",
      allocationOwner: "分配来源",
      allocationOwnerPickList: "拣货单",
      allocationOwnerTransformation: "转换单",
      batch: "批次",
      location: "库位",
      allocated: "已分配",
      allocationsLoadError: "无法加载实物分配。",
      retry: "重试",
      noAllocations: "尚未记录批次或货架实物分配。",
      loadErrorTitle: "无法加载库存预留",
      loadErrorDescription: "无法加载库存预留台账，请重试。",
      emptyTitle: "未找到库存预留",
      emptyDescription: "没有符合当前筛选条件的仓库库存承诺。",
      refreshing: "正在刷新库存预留...",
      status: {
        active: "有效",
        partial: "部分履行",
        consumed: "已消耗",
        released: "已释放",
        transferred: "已转移",
        closed: "已关闭",
      },
    },
    inventoryItemPage: {
      rawMaterial: "原材料",
      finishedGood: "成品",
      asset: "资产",
      service: "服务",
      loadingTitle: "正在加载商品...",
      loadingDescription: "正在加载商品详情，请稍候...",
      errorLoadingTitle: "加载商品失败",
      itemNotFound: "未找到商品",
      itemDetails: "商品详情",
      editItem: "编辑商品",
      addItemDetails: "补充商品信息",
      createNewItem: "创建新商品",
      itemDetailsDescription: "查看商品信息、价格层级和库存位置。",
      editItemDescription: "更新商品信息并在各标签中管理价格层级。",
      addItemDetailsDescription: "商品创建成功。继续在价格和库位标签中完成设置。",
      createNewItemDescription: "填写基础商品信息以创建新商品。保存后即可添加价格和库位信息。",
      createPageDescription: "添加新商品到库存",
      updatePageDescription: "更新商品信息",
      generalTab: "常规",
      overviewTab: "概览",
      pricesTab: "价格",
      unitOptionsTab: "单位选项",
      ledgerTab: "库存台账",
      locationsTab: "库位",
      basicInformation: "基础信息",
      itemCodeLabel: "商品编码 *",
      supplierCodeLabel: "供应商编码",
      sopLabel: "SOP",
      itemTypeLabel: "商品类型 *",
      selectItemType: "选择商品类型",
      itemNameLabel: "商品名称 *",
      chineseNameLabel: "中文名称",
      descriptionLabel: "描述",
      dimensionsSectionTitle: "尺寸",
      dimensionsSectionDescription: "用于下游计算的商品尺寸",
      lengthLabel: "长度",
      widthLabel: "宽度",
      heightLabel: "高度",
      dimensionUnitLabel: "尺寸单位",
      dimensionPlaceholder: "0.00",
      dimensionUnitPlaceholder: "毫米",
      itemImageLabel: "商品图片",
      classificationAndUnit: "分类与计量单位",
      categoryLabel: "分类 *",
      selectCategory: "选择分类",
      unitOfMeasureLabel: "计量单位 *",
      selectUom: "选择计量单位",
      pricingInformation: "价格信息",
      purchasePriceLabel: "采购价",
      importCostLabel: "进口成本",
      importCurrencyLabel: "进口币种",
      importCostDescription: "可选的供应商或进口币种采购成本。",
      selectImportCurrency: "选择币种",
      listPriceLabel: "售价 *",
      availableQtyLabel: "可用数量",
      reservedQtyLabel: "预留数量",
      onHandLabel: "现有库存",
      inventoryManagement: "库存管理",
      reorderLevelLabel: "补货水平",
      reorderLevelDescription: "当库存低于该水平时提醒",
      reorderQtyLabel: "补货数量",
      reorderQtyDescription: "建议补货数量",
      maxStockLevelLabel: "最高库存水平",
      customFieldsTitle: "自定义字段",
      customFieldsDescription: "随此商品导入或保存的附加元数据",
      noCustomFields: "此商品暂无自定义字段。",
      customFieldTrue: "是",
      customFieldFalse: "否",
      customFieldKeyLabel: "键",
      customFieldValueLabel: "值",
      customFieldKeyPlaceholder: "字段名称",
      customFieldValuePlaceholder: "字段值",
      addCustomField: "新增字段",
      deleteCustomField: "删除自定义字段",
      moreCustomFieldActions: "更多自定义字段操作",
      moreUnitOptionActions: "更多单位选项操作",
      addCustomFieldTitle: "新增自定义字段",
      editCustomFieldTitle: "编辑自定义字段",
      customFieldDialogDescription: "为此商品保存一个自定义字段。",
      saveCustomField: "保存字段",
      customFieldKeyRequired: "请输入每个自定义字段的键。",
      customFieldDuplicateKey: "自定义字段键不能重复。",
      customFieldsUpdated: "自定义字段已更新。",
      customFieldsUpdateError: "更新自定义字段失败。",
      customFieldDeleted: "自定义字段已删除。",
      customFieldDeleteError: "删除自定义字段失败。",
      itemInformationTitle: "商品信息",
      itemInformationDescription: "该商品的基本信息",
      itemInformationCreateDescription: "填写以下信息以创建新商品。",
      itemInformationEditDescription: "更新以下商品详细信息。",
      itemCodeImmutableDescription: "商品编码不可更改",
      activeStatusLabel: "启用状态",
      activeStatusDescription: "设置该商品是否启用并可供使用",
      editItemAction: "编辑商品",
      backToItems: "返回商品列表",
      noCategory: "无分类",
      uncategorized: "未分类",
      perUnitPrefix: "每",
      marginLabel: "毛利率",
      reorderQtyShortLabel: "补货量",
      baseUomLabel: "基础计量单位",
      noImage: "暂无图片",
      barcodeLabel: "条码",
      barcodeImageAlt: "条码 {barcode}",
      primaryBarcodeDescription: "此商品的基础单位条码。",
      barcodeGeneratedDescription: "基础单位条码会自动生成，不能在这里编辑。",
      noBarcode: "暂无条码",
      unitOptionsTitle: "单位选项",
      unitOptionsDescription: "按商品定义的单位、数量和条码。",
      addUnitOption: "新增单位选项",
      editUnitOption: "编辑单位选项",
      unitOptionDialogDescription: "设置此商品单位选项的数量和默认行为。",
      noUnitOptions: "暂无单位选项。",
      noUnitOptionsDescription: "添加第一个单位选项以开始使用。",
      unitLabel: "单位",
      qtyPerUnitLabel: "每单位数量",
      statusLabel: "状态",
      actionsLabel: "操作",
      displayLabelLabel: "显示标签",
      displayLabelPlaceholder: "可选的显示名称覆盖",
      defaultLabel: "默认",
      activeLabel: "启用",
      inactiveLabel: "停用",
      baseLabel: "基础",
      setDefaultAction: "设为默认",
      showInInventoryAction: "在库存中显示",
      removeFromInventoryPreviewAction: "移除库存预览",
      inventoryPreviewLabel: "库存预览",
      inventoryPreviewEnabled: "库存预览单位已更新。",
      inventoryPreviewDisabled: "库存预览单位已移除。",
      inventoryPreviewSaveError: "无法保存库存预览单位，请重试。",
      inventoryPreviewInvalidRequestError: "请刷新单位选项并重新选择该单位，然后重试。",
      inventoryPreviewForbiddenError: "您无权更改库存预览单位。请联系管理员获取商品编辑权限。",
      inventoryPreviewNotFoundError: "该单位选项已不可用。请刷新单位选项并选择其他单位。",
      inventoryPreviewIneligibleError: "请选择基础单位以外的启用单位选项，然后重试。",
      deactivateAction: "停用",
      activateAction: "启用",
      deleteAction: "删除",
      saveUnitOption: "保存单位选项",
      defaultUnitOptionDescription: "在商品相关流程中默认使用此单位选项。",
      activeUnitOptionDescription: "停用后，该选项不会出现在后续选择中。",
      unitOptionValidationError: "请选择单位并输入大于 0 的数量。",
      unitOptionDuplicateError: "已存在相同单位和数量的单位选项。",
      unitOptionAdded: "单位选项已新增。",
      unitOptionUpdated: "单位选项已更新。",
      unitOptionDeleted: "单位选项已删除。",
      unitOptionActivated: "单位选项已启用。",
      unitOptionDeactivated: "单位选项已停用。",
      unitOptionDefaultUpdated: "默认单位选项已更新。",
      unitOptionSaveError: "保存单位选项失败。",
      unitOptionDeleteError: "删除单位选项失败。",
      qrCodeLabel: "二维码",
      noQrCode: "暂无二维码",
      pricingDetailsTitle: "价格详情",
      pricingDetailsDescription: "成本和价格信息",
      profitMarginLabel: "利润率",
      reorderSettingsDescription: "补货设置和阈值",
      inTransitLabel: "在途",
      itemImageDescription: "上传或更新商品图片",
      qrCodeReadonlyDescription: "SKU 二维码自动生成，不能在这里编辑。",
      noQrCodeAvailable: "暂无可用二维码",
      workflowInfo: "填写以下基础商品信息。保存后即可添加价格层级和库位详情。",
      close: "关闭",
      cancel: "取消",
      edit: "编辑",
      saving: "保存中...",
      updateItem: "更新商品",
      saveAndContinue: "保存并继续",
      itemCodePlaceholder: "ITEM-001",
      supplierCodePlaceholder: "供应商商品编码",
      itemNamePlaceholder: "输入商品名称",
      chineseNamePlaceholder: "可选中文名称",
      descriptionPlaceholder: "输入描述",
      purchasePricePlaceholder: "0.00",
      importCostPlaceholder: "0.00",
      sopPlaceholder: "0.00",
      sopDescription: "可选的商品级 SOP 值，预留用于未来功能。",
      sopReadonlyDescription: "您可以查看 SOP，但没有编辑权限。",
      listPricePlaceholder: "0.00",
      reorderLevelPlaceholder: "0",
      reorderQtyPlaceholder: "0",
      updateSuccess: "商品更新成功",
      missingCompany: "用户公司信息不可用",
      createSuccess: "商品创建成功！",
      createSuccessDescription: "现在可以添加价格和库位信息",
      updateError: "更新商品失败",
      createError: "创建商品失败",
    },
    itemValidation: {
      codeRequired: "商品编码为必填项",
      codeMax: "商品编码不能超过50个字符",
      codeFormat: "商品编码只能包含大写字母、数字、空格和连字符",
      nameRequired: "商品名称为必填项",
      nameMax: "商品名称不能超过200个字符",
      chineseNameMax: "中文名称不能超过200个字符",
      supplierCodeMax: "供应商编码不能超过100个字符",
      sopMin: "SOP 必须大于或等于0",
      descriptionMax: "描述不能超过1000个字符",
      uomRequired: "计量单位为必填项",
      categoryRequired: "分类为必填项",
      purchasePriceMin: "采购价必须大于或等于0",
      importCostMin: "进口成本必须大于或等于0",
      importCurrencyRequired: "填写进口成本时必须选择进口币种",
      listPriceMin: "标价必须大于或等于0",
      dimensionMin: "尺寸必须大于或等于0",
      reorderLevelMin: "补货水平必须大于或等于0",
      reorderQtyMin: "补货数量必须大于或等于0",
    },
    itemLocationsTab: {
      searchLocations: "搜索库位地址",
      locationMapOffFloorCount: "有 {count} 个库存库位不在此楼层或没有已标记的上级货架。",

      title: "库位",
      description: "按仓库库位显示库存。每个仓库均为此商品设置一个首选库位。",
      moveStock: "移动库存",
      locationMap: "库位地图",
      locationMapTitle: "商品库位地图",
      locationMapDescription: "选择仓库以查看当前存放此商品的所有已映射货架。",
      locationMapItem: "商品",
      locationMapWarehouse: "仓库",
      locationMapLoading: "正在加载库位地图",
      locationMapLoadError: "无法加载库位地图",
      locationMapLoadErrorDescription: "请检查您的访问权限或网络连接，然后重试。",
      locationMapRetry: "重试",
      locationMapNotConfigured: "尚未配置楼层地图",
      locationMapNotConfiguredDescription: "请先为此仓库配置楼层地图，再查看商品库位。",
      locationMapNoMappedLocations:
        "这些货架未显示在此楼层。请选择其他楼层或配置其标记：{locations}",
      locationMapItemRack: "存放此商品的货架",
      locationMapImageError: "无法显示楼层平面图。",
      loadError: "加载商品库位失败。",
      empty: "未找到库位库存。",
      warehouse: "仓库",
      onHand: "现有库存",
      reserved: "已预留",
      available: "可用数量",
      maxStock: "最高库存",
      inTransit: "在途",
      estArrival: "预计到达",
      editMaxStock: "设置最高",
      printBatchQr: "打印二维码",
      printingBatchQr: "正在打印...",
      printBatchQrSuccess: "已打开 {count} 个批次二维码标签，可进行打印",
      printBatchQrError: "打印批次二维码标签失败",
      batchLabelReference: "商品批次",
      batchPrintDialogTitle: "打印批次二维码标签",
      batchPrintDialogDescription: "为批次 {batch} 打印标签，当前现有数量为 {quantity}。",
      batchLabelCount: "标签数量",
      batchLabelCountHelp: "请输入 1 到 {max} 之间的整数。",
      invalidBatchLabelCount: "请输入 1 到 {max} 之间的整数标签数量。",
      printBatchLabels: "打印标签",
      batchPrintUnit: "单位",
      selectBatchPrintUnit: "选择单位",
      batchPrintUnitHelp: "每个标签的数量采用所选单位的每单位数量。不会拆分当前现有数量。",
      preferredRackUpdated: "首选库位已更新",
      preferredLocationUnavailable:
        "此库位无法存放库存。请选择启用且允许存放库存的库位作为首选库位。",
      updatePreferredRackError: "更新首选库位失败",
      maxStockUpdated: "最高库存水平已更新",
      maxStockError: "更新最高库存水平失败",
      selectWarehouseForMaxStock: "请选择要更新最高库存的仓库。",
      enterValidMaxStock: "请输入有效的最高库存水平。",
      selectDifferentLocations: "请选择两个不同的库位。",
      enterValidQuantity: "请输入不超过1,000,000,000的正数，最多保留两位小数。",
      stockMoved: "库存移动成功",
      moveStockError: "移动库存失败",
      batchCode: "批次编码",
      receivedDate: "收货日期",
      expirationDate: "到期日期",
      editExpiration: "编辑到期日期",
      moreBatchActions: "更多批次操作",
      clearExpiration: "清空日期",
      expirationBatchDescription: "批次 {batch}。更改将应用于存放此批次的所有库位。",
      expirationInvalid: "请输入有效的到期日期，或清空日期。",
      expirationNotFound: "此批次已不可用。请关闭此对话框并刷新列表。",
      expirationForbidden: "您无权编辑批次到期日期。请联系管理员获取权限。",
      expirationSaveFailed: "无法保存到期日期。请重试。",

      moveDialogTitle: "移动库存",
      moveDialogDescription: "在同一业务单元内的库位或仓库之间移动库存。",
      sourceWarehouseLabel: "来源仓库",
      destinationWarehouseLabel: "目标仓库",
      moveUnitLabel: "单位",
      moveBatchLabel: "批次",
      moveAllBatchesHelp:
        "已选择来源库位的全部批次，取消勾选的批次除外。库存将优先从最早的已选批次扣减。",
      moveSelectedBatchesHelp: "仅移动已勾选的批次。库存将优先从最早的已勾选批次扣减。",
      moveBatchSelectAll: "全选",
      moveBatchSelectionRequired: "请至少勾选一个要移动的批次。",
      moveBatchLimitExceeded: "最多只能单独选择 {limit} 个批次。如需移动全部批次，请使用“全选”。",
      moveBatchNoneSelected: "未选择批次。",
      moveBatchCountSelected: "已在所有页中选择 {count} 个。",
      moveBatchAllSelected: "已选择全部批次，包括其他页中的批次。",
      moveBatchAllExceptSelected: "已选择全部批次，其中 {count} 个已取消勾选。",
      moveBatchPageContext: "第 {page} 页，每页最多 {size} 个批次。",
      moveBatchAvailable: "可用：{quantity} {unit}",
      moveSelectedBatchesAvailable: "已选 {count} 个批次可用：{quantity} {unit}",
      moveBatchesLoading: "正在加载批次...",
      moveBatchesEmpty: "此库位没有有可用库存的批次。",
      moveBatchesError: "无法加载批次。",
      moveBatchesRetry: "重试",
      moveBatchInsufficientStock:
        "即使来源库位库存充足，所选批次的可用库存也已不足。请减少数量、勾选更多批次，或选择“全选”以跨全部批次移动。",
      moveBatchUnavailable: "某个所选批次在来源库位已不可用。请移除不可用批次或选择其他来源。",
      moveRemoveUnavailableBatches: "移除不可用批次",
      moveFullAvailabilityNotMovable:
        "所选的全部数量 {quantity} {unit} 无法一次移动，因为数量最多保留两位小数且不能超过1,000,000,000。请输入较小的数量。",
      moveSourceAvailable: "来源可用库存：{quantity} {unit}",
      moveAvailabilityUnavailable: "无法获取来源库存。请重试以检查可用库存。",
      moveAvailabilityLoading: "正在检查可用库存...",
      moveTotalQuantity: "总数量：{quantity} {unit}",
      moveQuantityInvalid:
        "请输入最多两位小数的正数。换算后的基本单位数量也必须最多保留两位小数，且不能超过1,000,000,000。",
      moveStockQuantityInvalid: "请输入最多两位小数的正数。",
      moveQuantityHelp:
        "数量默认为所选批次的全部库存。如需移动较少数量，请修改该数量。库存将以基本单位（{unit}）按已选批次先进先出顺序移动。",
      moveUnauthorized: "请重新登录后再移动库存。",
      moveForbidden: "您没有在此业务单元移动库存的权限。请联系管理员申请权限。",
      moveContextInvalid: "请先选择有效的业务单元，再移动库存。",
      moveDetailsInvalid: "请选择不同的来源和目标库位，并输入最多两位小数的正数数量。",
      moveWarehouseInvalid: "请选择当前业务单元内启用的来源仓库和目标仓库。",
      moveLocationInvalid: "请选择所选仓库内启用且可存储的库位。",
      moveItemUnavailable: "此商品已不可用。请刷新商品后重试。",
      moveInsufficientStock: "来源库位的可用库存不足。请刷新库存、减少数量或选择其他来源库位。",
      moveDestinationUnavailable: "目标库存记录已停用或删除。请恢复记录或选择其他目标。",
      moveBatchConflict:
        "目标仓库存在相同批次代码但收货日期或有效期不同的记录（包括一方未设置有效期），或已删除的批次。请核对批次日期并更正不准确的记录，或选择其他仓库。",
      selectWarehouse: "选择仓库",
      fromLocationLabel: "来源库位",
      toLocationLabel: "目标库位",
      quantityLabel: "数量",
      quantityPlaceholder: "输入要移动的数量",
      maxStockDialogTitle: "设置最高库存",
      maxStockDialogDescription: "设置 {warehouse} 的最高库存阈值。",
      maxStockDialogDescriptionFallback: "设置此仓库的最高库存阈值。",
      maxStockPlaceholder: "留空则停用",
      maxStockHelp: "当可用库存超过此仓库阈值时，商品会标记为库存过量。",
      saveMaxStock: "保存最高库存",
      unnamed: "未命名",
      cancel: "取消",
      saving: "保存中...",
      moving: "移动中...",
      preferredBadge: "首选",
      whereStored: "存放位置",
      stockTreeLabel: "{warehouse} 中按库位划分的库存",
      onLocationItself: "直接存放在 {location}",
      treeLoadError: "无法加载这些库位。",
      showMoreLocations: "再显示 {count} 个",
      includingSublocations: "含下级库存",
      storedHere: "本库位存放",
      setAsPreferred: "设为首选",
      moveFromHere: "从此处移动库存",
      insideLocation: "{location} 内",
      moreInTree: "树中还有 {count} 个",
      storedDirectlyOn: "直接存放在 {location}",
      batchesIn: "{location} 中的批次",
      selectLocationHint: "选择一个库位以查看其批次和操作。",
      locationsHoldingItem: "{count} 个库位存有此物料",
      preferredLocation: "首选库位",
      preferredNotSet: "未设置",
      changePreferredLocation: "更改",
      preferredDialogTitle: "首选库位",
      preferredDialogDescription: "选择此物料在 {warehouse} 中的新库存上架位置。",
      savePreferred: "保存",
    },
    itemPricesTab: {
      title: "商品价格",
      description: "管理此商品的多层级价格（如出厂价、批发价、建议零售价）",
      addPrice: "新增价格",
      deleteSuccess: "价格删除成功",
      deleteError: "删除价格失败",
      morePriceActions: "更多价格操作",
      empty: "此商品暂无价格。",
      emptyDescription: "添加第一个价格层级以开始使用。",
      priceTier: "价格层级",
      tierName: "层级名称",
      price: "价格",
      effectiveFrom: "生效开始",
      effectiveTo: "生效结束",
      status: "状态",
      active: "启用",
      inactive: "停用",
      actions: "操作",
      deleteTitle: "删除价格",
      deleteDescription: "确定要删除此价格吗？",
      deleteDescriptionWithName: "确定要删除“{name}”的价格 ₱{price} 吗？此操作无法撤销。",
    },
    priceFormDialog: {
      editTitle: "编辑价格",
      createTitle: "创建价格",
      editDescription: "更新价格层级信息",
      createDescription: "为此商品新增价格层级",
      priceTierCodeLabel: "价格层级代码",
      priceTierCodeRequired: "价格层级代码为必填项",
      priceTierCodePlaceholder: "例如：fc、ws、srp",
      commonTiers: "常用层级",
      priceTierNameLabel: "价格层级名称",
      priceTierNameRequired: "价格层级名称为必填项",
      priceTierNamePlaceholder: "例如：出厂价、批发价",
      priceLabel: "价格",
      priceRequired: "价格为必填项",
      priceMin: "价格必须大于或等于0",
      pricePlaceholder: "0.0000",
      currencyCodeLabel: "币种代码",
      currencyCodePlaceholder: "PHP",
      currencyCodeDescription: "默认：PHP（菲律宾比索）",
      effectiveFromLabel: "生效开始",
      effectiveFromRequired: "生效开始日期为必填项",
      effectiveToLabel: "生效结束（可选）",
      effectiveToDescription: "留空表示不过期",
      activeLabel: "启用",
      cancel: "取消",
      updateAction: "更新价格",
      createAction: "创建价格",
      createSuccess: "价格创建成功",
      createError: "创建价格失败",
      updateSuccess: "价格更新成功",
      updateError: "更新价格失败",
      noPriceSelected: "未选择价格",
    },
    stockTransactionsPage: {
      title: "库存交易",
      subtitle: "跟踪所有库存移动和调整",
      newTransaction: "新建交易",
      searchPlaceholder: "搜索商品编码、名称或单号",
      startDate: "交易起始日期",
      endDate: "交易结束日期",
      clearDates: "清除日期",
      invalidDateRange: "请输入四位数年份的日期。结束日期不得早于起始日期。",
      typePlaceholder: "类型",
      allTypes: "所有类型",
      stockIn: "入库",
      stockOut: "出库",
      transfer: "调拨",
      adjustment: "调整",
      createdAt: "创建时间",
      type: "类型",
      item: "商品",
      warehouse: "仓库",
      location: "库位",
      quantity: "数量",
      reference: "参考单号",
      reason: "原因",
      createdBy: "创建人",
      loadingError: "加载库存交易失败。请重试。",
      emptyTitle: "未找到库存交易",
      emptyDescription: "请尝试调整搜索条件或筛选项。",
      badgeIn: "入库",
      badgeOut: "出库",
      badgeTransfer: "调拨",
      badgeAdjustment: "调整",
    },
    stockTransactionDetail: {
      titleDescription: "库存交易详情",
      transactionInformation: "交易信息",
      transactionCode: "交易编码",
      type: "类型",
      status: "状态",
      transactionDate: "交易日期",
      reference: "参考单号",
      notes: "备注",
      locationInformation: "库位信息",
      sourceLocation: "来源位置",
      destinationLocation: "目标位置",
      location: "库位",
      locationUnavailable: "无库位信息",
      createdBy: "创建人",
      createdAt: "创建时间",
      transactionItems: "交易项目",
      itemCode: "商品编码",
      itemName: "商品名称",
      qtyBefore: "变动前数量",
      quantity: "数量",
      qtyAfter: "变动后数量",
      unitCost: "单位成本",
      totalCost: "总成本",
      stockValueChanges: "库存价值变化",
      item: "商品",
      valuationRate: "计价率",
      valueBefore: "变动前价值",
      valueAfter: "变动后价值",
      change: "变化",
      totalCostLabel: "总成本",
      stockIn: "入库",
      stockOut: "出库",
      transfer: "调拨",
      adjustment: "调整",
      statusPosted: "已过账",
      statusDraft: "草稿",
      statusCompleted: "已完成",
      statusCancelled: "已取消",
      loadError: "加载库存交易失败",
    },
    stockAdjustmentsPage: {
      title: "库存调整",
      subtitle: "管理库存修正和调整",
      createAdjustment: "创建调整",
      searchPlaceholder: "搜索调整单...",
      statusPlaceholder: "状态",
      typePlaceholder: "类型",
      allStatus: "所有状态",
      allTypes: "所有类型",
      draft: "草稿",
      pending: "待处理",
      approved: "已批准",
      rejected: "已拒绝",
      posted: "已过账",
      physicalCount: "盘点",
      damage: "损坏",
      loss: "损失",
      found: "盘盈",
      qualityIssue: "质量问题",
      other: "其他",
      adjustmentNumber: "调整单号",
      type: "类型",
      date: "日期",
      warehouse: "仓库",
      location: "库位",
      reason: "原因",
      totalValue: "总价值",
      status: "状态",
      actions: "操作",
      loadingError: "加载库存调整失败。请重试。",
      emptyTitle: "未找到库存调整",
      emptyDescription: "创建第一张调整单以开始使用。",
      itemsCount: "{count, plural, one {# 个项目} other {# 个项目}}",
      post: "过账",
      deleteTitle: "删除库存调整",
      deleteDescription: "确定要删除调整单 {code} 吗？此操作无法撤销。",
      deleting: "删除中...",
      postTitle: "过账库存调整",
      postDescription: "确定要过账调整单 {code} 吗？",
      postStepCreateTransaction: "创建库存交易",
      postStepUpdateStock: "更新仓库库存数量",
      postStepUpdateLedger: "更新库存台账",
      summaryLabel: "这将会",
      postActionWarning: "此操作无法撤销。",
      postSuccess: "库存调整已过账。",
      posting: "过账中...",
      postAction: "过账调整",
      detailsTitle: "库存调整详情",
      detailsDescription: "查看调整单 {code}",
      detailsLoadError: "无法加载此库存调整单的详情。",
      retryLoadingDetails: "重新加载详情",
      stockTransaction: "库存交易",
      noLocation: "--",
      detailsNoLocation: "未指定库位",
      detailsNoNotes: "无备注",
      stockTransactionPending: "过账时生成",
      editAdjustment: "编辑调整单",
    },
    stockAdjustmentForm: {
      editTitle: "编辑库存调整",
      createTitle: "创建库存调整",
      editDescription: "编辑调整单 {code}",
      createDescription: "设置库存变动的位置和原因，然后为每个批次添加一条明细。",
      generalInformation: "基本信息",
      adjustmentTypeLabel: "调整类型",
      selectType: "选择类型",
      adjustmentDateLabel: "调整日期",
      warehouseLabel: "仓库",
      selectWarehouse: "选择仓库",
      warehouseUnavailable: "当前业务单元未分配启用的仓库",
      locationLabel: "库位",
      selectLocation: "选择库位",
      selectWarehouseFirst: "请先选择仓库",
      reasonLabel: "原因",
      reasonPlaceholder: "输入调整原因",
      notesLabel: "备注（可选）",
      notesPlaceholder: "附加备注...",
      lineItemsTitle: "明细项目",
      addItem: "添加商品",
      selectWarehouseBeforeItems: "请先在上方选择仓库，然后为每个要调整的批次添加一条明细。",
      warehouseUnavailableBeforeItems: "当前业务单元必须先分配启用的仓库，才能添加商品。",
      noItems: "暂无明细",
      noItemsDescription: "为每个要调整的批次添加一条明细。",
      item: "商品",
      batch: "批次",
      currentQty: "当前",
      adjustedQty: "调整后",
      difference: "变动",
      unitCost: "单位成本",
      totalValue: "价值",
      actions: "操作",
      totalAdjustmentValue: "总价值影响",
      warehouseLockedHint: "已有明细时不可更改",
      locationHint: "过账时会在所选库位创建缺少的批次库位。",
      draftLocationRequired: "请选择库位，以便过账时为相关明细创建批次库位。",
      reselectBatchesForLocation: "请编辑标记的明细，并为此库位重新选择批次。",
      batchLocationNeedsReview: "请为此库位重新选择批次",
      newBatchTag: "新",
      removeLine: "移除明细",
      linesCount: "明细",
      increasesCount: "增加",
      decreasesCount: "减少",
      cancel: "取消",
      saving: "保存中...",
      updateAction: "更新调整",
      createAction: "创建调整",
      duplicateBatchLine: "该商品和批次已包含在调整中，请改为编辑现有明细。",
      stockAdjustmentLabel: "库存调整",
      printBatchMissing: "请先过账，再打印新批次库位的标签。",
      printBatchSuccess: "已打开 {count} 个批次二维码标签，可进行打印。",
      printBatchError: "打印批次二维码标签失败。",
      batchPrintDialogTitle: "打印批次二维码标签",
      batchPrintDialogDescription: "为批次 {batch} 打印标签，调整后数量为 {quantity}。",
      batchLabelCount: "标签数量",
      batchLabelCountHelp: "请输入 1 到 {max} 之间的整数。",
      invalidBatchLabelCount: "请输入 1 到 {max} 之间的整数标签数量。",
      printBatchLabels: "打印标签",
      printingBatchLabels: "正在打印...",
      batchPrintUnit: "单位",
      selectBatchPrintUnit: "选择单位",
      batchPrintUnitHelp: "每个标签的数量采用所选单位的每单位数量，不会拆分调整后数量。",
      batchPrintUnitLoadError: "无法加载单位选项，请重试后再打印。",
      batchPrintUnitUnavailable: "该商品没有可用于打印的启用单位选项。",
    },
    stockAdjustmentValidation: {
      adjustmentDateRequired: "调整日期为必填项",
      warehouseRequired: "仓库为必填项",
      reasonRequired: "原因为必填项",
    },
    stockAdjustmentLineItemDialog: {
      editTitle: "编辑库存调整",
      createTitle: "新增库存调整",
      editDescription: "更新以下调整明细",
      createDescription: "选择批次并输入调整量，预览会随输入实时更新。",
      itemLabel: "库存商品",
      chooseItem: "选择要调整的商品",
      searchByCodeOrName: "按编码或名称搜索...",
      batchEntryModeLabel: "批次来源",
      existingBatchMode: "现有批次",
      newBatchMode: "新批次",
      newBatchLocationRequired: "创建新批次前，请先选择调整库位。",
      batchLabel: "批次",
      chooseBatch: "选择要调整的批次",
      chooseItemBeforeBatch: "请先选择商品",
      searchByBatchOrQr: "按批次或二维码搜索...",
      noBatches: "未找到批次",
      loadingBatches: "正在加载批次...",
      receivedDateLabel: "收货日期",
      expirationDateLabel: "到期日期（可选）",
      manualBatchCodeLabel: "新批次编码",
      manualBatchCodePlaceholder: "输入批次编码",
      newBatchIncreaseOnlyHint: "新批次不可使用",
      batchOptionMeta: "{location} 的 {qty} 单位",
      unassignedLocation: "未分配库位",
      units: "单位",
      increaseStock: "增加库存",
      decreaseStock: "减少库存",
      quantityLabel: "数量",
      quantityPlaceholder: "0.00",
      unitCostLabel: "单位成本",
      newStockLevel: "新库存水平",
      currentStock: "当前库存",
      adjustment: "调整量",
      newStock: "新库存",
      valueImpact: "价值影响",
      valueImpactFormula: "{quantity} {uom} x {unitCost}",
      receivedOn: "收货于 {date}",
      onHandUnit: "{unit} 现有",
      increaseStockHint: "找回、退回或盘盈",
      decreaseStockHint: "损坏、丢失或盘亏",
      stockPreview: "库存预览",
      previewEmpty: "选择商品和批次后，可查看本次调整前后的现有库存。",
      before: "调整前",
      after: "调整后",
      change: "变动",
      exceedsOnHand:
        "现有库存仅 {available} {unit}。请将数量减少 {excess} {unit}，或改为增加库存。",
      draftSaveHint: "过账时会调整库存，并创建缺少的批次库位。",
      cancel: "取消",
      updateAction: "更新调整",
      createAction: "添加调整",
    },
    stockAdjustmentLineItemValidation: {
      itemRequired: "商品为必填项",
      batchRequired: "批次为必填项",
      uomRequired: "计量单位为必填项",
      currentQtyMin: "当前数量不能为负数",
      adjustedQtyMin: "调整后数量不能为负数",
      unitCostMin: "单位成本不能为负数",
      newBatchIncreaseOnly: "新批次只能增加库存",
      batchLocationIncreaseRequired: "此批次在所选库位没有库存。请从零开始输入正数增加量。",
      newBatchPositiveQuantity: "请输入大于零的新批次数量",
      batchAlreadyExistsInWarehouse: "该批次编码已存在于所选仓库，请改用“现有批次”。",
      saveNotFound: "此调整已不可用。请刷新列表并选择其他草稿。",
      saveNotDraft: "此调整已不是草稿。请刷新列表后再操作。",
      saveBusinessUnitRequired: "请选择业务单元后重新保存。",
      saveFieldsRequired: "请填写调整类型、日期、仓库和原因后保存。",
      saveItemsRequired: "请至少添加一个物料后保存。",
      saveWarehouseInvalid: "请选择属于当前业务单元的仓库。",
      saveItemInvalid: "请检查各调整物料的数量和成本后重试。",
      saveItemMissing: "某物料已不可用。请移除并选择可用物料。",
      saveEnteredUnitInvalid: "输入数量或单位与库存变动不一致。请重新选择单位并输入数量。",
      saveUomInvalid: "某计量单位已不可用。请为相关物料重新选择单位。",
      saveBatchLocationInvalid: "所选批次库位已无效。请重新选择此仓库中的批次。",
      saveBatchRequired: "请为每个物料选择现有批次或输入批次编码。",
      saveLocationRequired: "添加新批次前请选择仓库库位。",
      saveLocationInvalid: "所选库位不属于此仓库。请选择其他库位。",
      saveForbidden: "您无法保存此调整。请检查业务单元或联系管理员获取权限。",
      saveWarehouseImmutable: "无法更改仓库。请为其他仓库创建新的调整。",
      saveFailed: "无法保存库存调整。请检查详细信息后重试。",
      postNoNetChange: "此调整的库存净变动为零。请检查数量后再过账。",
      postInsufficientStock: "未预留的库存不足。请检查草稿中的批次数量。",
      postForbidden: "您无法过账此调整。请检查业务单元或联系管理员获取权限。",
      postFailed: "无法过账库存调整。请检查详细信息后重试。",
      receivedDateInvalid: "请为每个新批次输入有效的收货日期。",
      expirationDateInvalid: "请为每个新批次输入有效的到期日期，或留空。",
      receivedDateConflict: "此批次已有不同的收货日期。请使用原收货日期或其他批次编码。",
      batchAvailabilityCheckFailed: "无法验证批次编码。请检查网络连接，或修改编码后重试。",
    },
    deliveryNotesPage: {
      title: "送货单",
      subtitle: "管理库存调拨履行的送货单生命周期",
      createDn: "创建送货单",
      searchPlaceholder: "搜索送货单...",
      previous: "上一页",
      next: "下一页",
      pageOf: "第 {page} 页，共 {totalPages} 页",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      draft: "草稿",
      confirmed: "已确认",
      queuedForPicking: "待拣货",
      pickingInProgress: "拣货中",
      dispatchReady: "待发运",
      dispatched: "已发运",
      received: "已接收",
      voided: "已作废",
      dnNo: "送货单号",
      requestedBy: "申请方",
      fulfilledBy: "履行方",
      otherBusinessUnit: "业务单元",
      pickList: "拣货单",
      status: "状态",
      actions: "操作",
      emptyTitle: "未找到送货单",
      emptyFilteredDescription: "请调整搜索条件或筛选项。",
      emptyDescription: "创建第一张送货单以开始使用。",
      noValue: "--",
      view: "查看",
      generatingPdf: "正在生成 PDF...",
      printPdf: "打印 PDF",
      confirm: "确认",
      queuePicking: "加入拣货",
      dispatch: "发运",
      receive: "接收",
      void: "作废",
      createDialogTitle: "创建送货单",
      createDialogDescription:
        "选择申请业务单元，然后分配其已批准的申请行项目。系统将自动选择来源仓库。",
      requestingBusinessUnit: "申请业务单元",
      selectRequestingBusinessUnit: "选择申请业务单元",
      requestSourceBusinessUnit: "申请来源业务单元",
      selectSourceBusinessUnit: "选择来源业务单元",
      fulfillmentMode: "履行方式",
      selectFulfillmentMode: "选择履行方式",
      transferToStore: "调拨到门店",
      customerPickupWarehouse: "客户自提（仓库）",
      fulfillmentModeHint: "客户自提将跳过目标库存接收入账，改为直接完成提货。",
      notes: "备注",
      sourceBuLabel: "来源业务单元：",
      selectRequestingBuHint: "选择申请业务单元以加载其已批准的库存申请行项目",
      eligibleLabel: "可用：",
      selectedLabel: "已选：",
      selectSourceBuHint: "请选择来源业务单元以加载库存调拨行项目",
      use: "使用",
      sr: "申请单",
      item: "商品",
      requested: "申请数量",
      qtyPerUnit: "每单位数量",
      totalQty: "总数量",
      allocatable: "可分配",
      allocated: "已分配",
      availableLabel: "可用：",
      insufficientInventory: "此分配的库存不足。",
      inventoryAvailabilityLoading: "请等待库存可用量加载完成。",
      inventoryAvailabilityError: "无法加载完整的库存可用量。请重试后再创建送货单。",
      retryInventoryAvailability: "重试",
      allocationExceedsAvailable: "{item} 的分配数量超过允许的最大值（{quantity}）。",
      createSuccess: "送货单已创建",
      noEligibleLines: "该来源业务单元没有符合条件的库存调拨行项目",
      cancel: "取消",
      create: "创建",
      action: "操作",
      actionDescriptionFallback: "查看详情并确认操作。",
      loadingDetails: "正在加载详情...",
      loadDetailsError: "无法加载送货单详情。",
      source: "来源",
      sourceWarehouse: "来源仓库",
      destination: "目的地",
      request: "申请单",
      unit: "单位",
      picked: "已拣货",
      dispatchedQty: "已发运",
      assignPickers: "分配拣货员",
      searchNameOrEmail: "搜索姓名或邮箱...",
      noPickersFound: "未找到拣货员",
      pickersSelected: "已选择 {count} 名拣货员",
      pickingInstructions: "拣货说明",
      optionalPickingInstructions: "可选的拣货说明...",
      driverName: "司机姓名",
      enterDriverName: "输入司机姓名",
      helperName: "助手",
      enterHelperName: "输入助手姓名",
      deliveryTime: "送货时间",
      plateNumber: "车牌号",
      enterPlateNumber: "输入车牌号",
      dispatchNotes: "发运备注",
      optionalDispatchNotes: "可选的发运备注...",
      receiveNotes: "接收备注",
      optionalReceiveNotes: "可选的接收备注...",
      voidReason: "作废原因",
      voidReasonPlaceholder: "请提供作废此送货单的原因...",
      confirmCreatePickList: "确认创建拣货单",
      confirmDispatch: "确认发运",
      confirmReceive: "确认接收",
      confirmVoid: "确认作废",
      unknownWarehouse: "未知仓库",
      receivingWarehousePending: "接收时选择收货仓库",
      receivingWarehouse: "收货仓库",
      receivingWarehouseHint: "选择接收库存要存放的仓库。",
      receivingWarehouseRequired: "开始接收前请选择收货仓库。",
      confirmStartReceiving: "开始接收",
      startReceivingSuccess: "已开始接收",
      startReceivingError: "开始送货单接收失败",
      createError: "无法创建送货单。请检查分配数量后重试。",
      selectedBatchInsufficient: "所选批次的库存已不足。请减少分配数量或修改库存申请中的批次。",
      wholePackageAllocation: "请按整箱或整包分配。",
      allocationChanged: "此表单打开期间，库存申请已分配。请刷新并核对剩余数量后重试。",
      confirmTitle: "确认送货单",
      queuePickingTitle: "加入拣货",
      dispatchTitle: "发运送货单",
      receiveTitle: "接收送货单",
      voidTitle: "作废送货单",
      confirmDescription: "请查看以下详情，然后确认此送货单。",
      queuePickingDescription: "查看此送货单，分配拣货员，然后创建拣货单。",
      dispatchDescription: "查看详情并确认发运。发运数量将使用已拣货数量。",
      receiveDescription: "选择目标仓库以开始接收此送货单。",
      voidDescription: "查看详情并确认作废。",
    },
    deliveryNoteReceivingScan: {
      invalidScan: "请检查扫描的代码和数量。",
      scanFullQr: "无法通过此箱号匹配商品。请扫描箱子上的完整二维码以读取商品详情。",
      itemNotFound: "此二维码无法识别可用商品。请检查标签并重新扫描。",
      lookupFailed: "无法识别商品。请重新扫描。",
      ambiguousUnit: "此代码匹配多个商品单位。请扫描箱子上的完整二维码。",
      ambiguousItem: "此代码匹配多个商品。请扫描箱子上的完整二维码。",
      chooseDeliveryNoteLine: "选择送货单行项目",
      chooseDeliveryNoteLineHint: "此扫描匹配多个行项目。请选择该箱对应的库存申请和来源仓库。",
      selectedDeliveryNoteLineInvalid:
        "所选送货单行项目与此扫描不符。请刷新送货单或扫描正确的批次。",
      receivingScanForbidden: "您无权为此送货单记录收货扫描。",
      startReceivingFirst: "请先开始收货，再记录收货扫描。",
      deliveryNoteLineQuantity: "已收 {received}，应收 {dispatched}",
      scannedBatch: "已扫描批次 {batch}",
      sourceBatchAmbiguous: "此批次编号匹配多个来源批次。请核对来源批次后再接收此商品。",
      invalidReceivingReview: "请检查收货审核备注后重试。备注最多可包含 4,000 个字符。",
      scanQuantityRequired: "扫描的代码必须包含大于零的数量。",
      receivingScanRecorded: "已收货",
      receivingScanOverage: "已记录收货及超收",
      receivingScanUnexpected: "已记录意外商品，等待审核",
      confirmReceivingOverage: "确认超收",
      confirmReceivingOverageHint: "此扫描将使实收数量超过发运数量。请确认以记录超收。",
      deliveryNoteNotFound: "找不到该送货单。",
      unexpectedItemNotFound: "找不到此意外商品扫描记录。请刷新后重试。",
      unexpectedItemReviewed: "此意外商品已审核，无法移除。",
      unexpectedItemReceivingClosed: "只能在收货进行中时移除意外商品。",
      unexpectedItemVoidFailed: "无法移除意外商品。请刷新后重试。",
    },
    deliveryNoteDetailPage: {
      itemsAddedSuccess: "送货单项目已添加并加入拣货队列",
      itemsAddFailed: "添加送货单项目失败。请刷新后重试。",
      itemsAddForbidden: "您没有权限向此送货单添加项目。",
      itemsAddNotFound: "找不到该送货单。",
      itemsAddNotDispatched: "只能在送货单发运后添加项目。",
      itemsAddBusinessUnitMismatch: "库存申请与送货单的业务单元不匹配。",
      itemsAddInvalid: "请检查所选项目和数量，然后重试。",
      itemsAddDuplicate: "所选库存申请项目已存在于此送货单中。",
      itemsAddIneligible: "所选库存申请已不再符合分配条件。",
      itemsAddQuantityExceeded: "分配数量超过了申请的剩余数量。",
      itemsAddPickerInvalid: "请至少选择一名有效的拣货员。",
      itemsAddActivePickList: "请先完成或取消当前拣货单，再添加更多项目。",
      itemsAddInsufficientInventory: "来源仓库中没有足够的可拣库存。",
      loading: "加载中...",
      loadError: "加载送货单失败。",
      loadErrorDescription: "请刷新页面后重试。",
      title: "送货单",
      confirm: "确认",
      queuePicking: "加入拣货",
      void: "作废",
      status: "状态",
      fulfillingBusinessUnit: "履行业务单元",
      requestingBusinessUnit: "请求业务单元",
      linkedPickList: "关联拣货单",
      otherBusinessUnit: "对方业务单元",
      noValue: "--",
      totalItems: "商品总数",
      totalAllocated: "已分配总数",
      totalShort: "短缺总数",
      itemDetails: "商品明细",
      stockRequest: "库存调拨",
      item: "商品",
      sourceWarehouse: "来源仓库",
      uom: "单位",
      allocated: "已分配",
      picked: "已拣货",
      short: "短缺",
      dispatchedQty: "已发运",
      expected: "应收",
      variance: "差异",
      actions: "操作",
      pickingControl: "拣货控制",
      pickingControlDescription: "拣货进度和状态流转在拣货单页面管理。",
      openPickLists: "打开拣货单",
      dispatchInformation: "发运信息",
      driverName: "司机姓名",
      enterDriverName: "输入司机姓名",
      helperName: "助手",
      enterHelperName: "输入助手姓名",
      deliveryTime: "送货时间",
      plateNumber: "车牌号",
      enterPlateNumber: "输入车牌号",
      driverSignature: "司机签名",
      required: "必填",
      dispatchNotes: "发运备注",
      optionalNotes: "可选备注",
      dispatching: "发运中...",
      confirmDispatch: "确认发运",
      receiveDelivery: "接收送货",
      receivingNotes: "接收备注",
      receiveNotes: "接收备注",
      discrepancyNotes: "差异备注",
      receivedQuantities: "接收数量",
      qty: "数量：",
      receiving: "接收中...",
      confirmReceive: "确认接收",
      receiveSuccess: "已接收送货单。",
      receiveFailed: "无法接收送货单。请刷新后重试。",
      submitReceivingAction: "提交收货",
      receiveDiscrepancyNotesRequired: "请填写差异备注后再提交。",
      receiveBatchExpirationConflict:
        "同一批次在来源仓库和目标仓库的收货日期或到期日期不同。请核对两处的批次记录，纠正错误后再试。",
      receiveLocationUnavailable:
        "收货仓库或存储库位不可用。请仓库管理员确认两者均已启用且库位可存放库存后，再重试。",
      receiveExpirationInvalid:
        "记录的收货日期与类别有效期计算出的到期日期无效。请核对收货日期，并在需要时到商品类别中缩短有效期，然后重试。",
      receiveForbidden: "您没有权限完成此收货操作。请联系管理员检查收货权限，刷新后再试。",
      acceptUnexpectedItemSuccess: "已接受未预期商品并计入库存。",
      acceptUnexpectedItemFailed: "无法接受未预期商品。请刷新后重试。",
      recordScanFailed: "无法记录收货扫描。请重试。",
      acceptOverageSuccess: "已接受超收数量并计入库存。",
      acceptOverageFailed: "无法接受超收数量。请刷新后重试。",
      voidInformation: "作废信息",
      voidReason: "作废原因",
      voidDeliveryNote: "作废送货单",
      reasonForVoidingOptional: "作废原因（可选）",
      timeline: "时间线",
      byUser: "由 {user}",
      createPickList: "创建拣货单",
      createPickListDescription: "为 {code} 分配拣货员。拣货员分配由拣货单负责。",
      assignPickers: "分配拣货员",
      searchNameOrEmail: "搜索姓名或邮箱...",
      noMatchingUsers: "未找到匹配的用户",
      pickersSelected: "已选择 {count} 名拣货员",
      pickingInstructions: "拣货说明",
      optionalPickingInstructions: "可选的拣货说明...",
      cancel: "取消",
      creating: "创建中...",
      created: "已创建",
      confirmed: "已确认",
      pickingStarted: "开始拣货",
      pickingCompleted: "完成拣货",
      dispatched: "已发运",
      received: "已接收",
      voided: "已作废",
      draft: "草稿",
      confirmedStatus: "已确认",
      queuedForPicking: "待拣货",
      pickingInProgress: "拣货中",
      dispatchReady: "待发运",
      dispatchedStatus: "已发运",
      receivedStatus: "已接收",
      voidedStatus: "已作废",
      lineState: "行状态",
      editQty: "编辑数量",
      voidItem: "作废行项目",
      addItems: "添加商品",
      addItemsDescription: "向此送货单添加可分配的库存调拨商品，并创建新的拣货单。",
      adjustItem: "调整已发运商品",
      adjustItemDescription: "减少已发运数量，或设为零以作废该行并回退库存。",
      newDispatchedQty: "新的已发运数量",
      reason: "原因",
      reasonOptional: "原因（可选）",
      saveAdjustment: "保存调整",
      savingAdjustment: "保存中...",
      pendingPicking: "待拣货",
      lineVoided: "已作废行",
      searchItems: "搜索库存调拨或商品...",
      noAllocatableItems: "没有可分配的库存调拨商品。",
      requestedQty: "申请数量",
      availableQty: "可分配数量",
      selectQtyToAdd: "添加数量",
      addSelectedItems: "添加商品并创建拣货单",
      creatingReplacementPickList: "正在创建拣货单...",
      receivingReviewPendingReview: "待审核",
      receivingReviewAccepted: "已接受",
      receivingReviewRejected: "已拒绝",
      receivingReviewResolved: "已解决",
      reviewedAt: "审核时间",
      unknownItem: "未知商品",
      unknownUnit: "未知单位",
      unknownStockRequest: "未知库存调拨",
    },
    pickListsPage: {
      title: "拣货单",
      subtitle: "管理拣货员分配、拣货数量和状态流转",
      searchPlaceholder: "搜索拣货单、送货单或分配人员...",
      filterStatus: "筛选状态",
      allStatuses: "所有状态",
      pending: "待处理",
      inProgress: "进行中",
      paused: "已暂停",
      done: "已完成",
      cancelled: "已取消",
      pickListNumber: "拣货单号",
      deliveryNote: "送货单",
      status: "状态",
      assignees: "分配人员",
      created: "创建时间",
      actions: "操作",
      emptyTitle: "未找到拣货单",
      emptyFilteredDescription: "请调整搜索条件或筛选项。",
      emptyDescription: "从送货单创建后，拣货单将显示在这里。",
      noValue: "--",
      noAssignees: "未分配人员",
      viewDetails: "查看详情",
      pickListDetails: "拣货单详情",
      deliveryNoteLabel: "送货单：",
      statusLabel: "状态：",
      assignedPickers: "已分配拣货员",
      unknown: "未知",
      pickListItems: "拣货单项目",
      item: "商品",
      pickLocation: "拣货位置",
      warehouse: "仓库",
      rack: "货架",
      batch: "批次",
      locationSku: "位置 SKU",
      loadingDetails: "正在加载拣货单详情",
      detailsLoadError: "无法加载拣货单详情，请重试。",
      uom: "单位",
      allocated: "已分配",
      picked: "已拣货",
      short: "短缺",
      cancelThisPickList: "取消此拣货单",
      cancelReasonPlaceholder: "取消原因（可选）",
      cancelPickList: "取消拣货单",
    },
    reorderManagementPage: {
      title: "补货管理",
      subtitle: "监控库存水平、管理补货建议并配置自动补货",
      noMatchingItemsForAlerts: "未找到与所选预警匹配的商品。",
      highPriority: "高优先级",
      mediumPriority: "中优先级",
      lowPriority: "低优先级",
      pending: "待处理",
      approved: "已确认",
      rejected: "已拒绝",
      ordered: "已下单",
      critical: "严重",
      warning: "警告",
      info: "信息",
      itemsOk: "库存正常商品",
      adequatelyStocked: "库存充足",
      lowStock: "低库存",
      belowReorderPoint: "低于补货点",
      belowMinimumLevel: "低于最低库存",
      pendingOrders: "待处理订单",
      awaitingApproval: "等待审批",
      estimatedCost: "预计成本",
      totalReorderValue: "补货总价值",
      reorderSuggestionsTab: "补货建议 ({count})",
      activeAlertsTab: "有效预警 ({count})",
      activeAlertsSubTab: "有效 ({count})",
      acknowledgedAlertsSubTab: "已确认 ({count})",
      configurationTab: "配置",
      reorderSuggestions: "补货建议",
      reorderSuggestionsDescription: "根据库存水平审查并批准自动补货建议",
      noReorderSuggestions: "当前没有补货建议",
      allItemsAdequatelyStocked: "所有商品库存均充足",
      itemCode: "商品编码",
      warehouse: "仓库",
      currentStock: "当前库存",
      reorderPoint: "补货点",
      suggestedQty: "建议数量",
      estimatedCostShort: "预计成本",
      supplier: "供应商",
      leadTime: "交货周期",
      leadTimeDays: "{count} 天",
      reason: "原因",
      approve: "批准",
      reject: "拒绝",
      stockLevelAlerts: "库存水平预警",
      stockLevelAlertsDescription: "需要立即关注商品的严重和警告预警",
      createStockRequisition: "创建库存请购",
      reorderAlertLineNote: "由补货预警创建",
      severity: "严重程度",
      item: "商品",
      stockLevel: "库存水平",
      policySource: "策略来源",
      message: "消息",
      action: "操作",
      noActiveAlerts: "没有有效预警",
      noAcknowledgedAlerts: "没有已确认预警",
      acknowledgedAlertsDescription: "已确认预警会在其预警条件仍然有效时显示在这里。",
      allStockLevelsAcceptable: "所有库存水平均在可接受范围内",
      selectAllAlerts: "选择所有预警",
      selectAlertFor: "选择 {itemName} 的预警",
      minLabel: "最小值",
      reorderShort: "补货点",
      acknowledge: "确认",
      unacknowledge: "恢复预警",
      acknowledgedAt: "确认时间",
      notAvailable: "不适用",
      seasonOverrideSource: "{season} 覆盖",
      itemDefaultSource: "商品默认值",
      seasonConfiguration: "季节配置",
      seasonConfigurationDescription: "定义按日期生效的补货季节。有效季节会按日期自动选择。",
      seasonCode: "季节编码",
      seasonName: "季节名称",
      effectiveFrom: "生效开始",
      effectiveTo: "生效结束",
      priority: "优先级",
      active: "启用",
      inactive: "停用",
      addSeason: "添加季节",
      createNewSeason: "创建新季节",
      createNewSeasonDescription: "定义一个季节期间，并为特定商品设置自定义补货规则。",
      seasonCodePlaceholder: "例如：SUMMER2024",
      seasonCodeHelp: "此季节的唯一标识",
      seasonNamePlaceholder: "例如：2024 夏季",
      seasonNameHelp: "此季节的描述性名称",
      effectiveFromHelp: "此季节的开始日期",
      effectiveToHelp: "此季节的结束日期",
      priorityHelp: "优先级较高的季节会优先生效",
      seasonActiveHelp: "只有启用的季节会应用补货规则",
      cancel: "取消",
      creating: "创建中...",
      createSeason: "创建季节",
      seasonCodeAndNameRequired: "季节编码和名称为必填项",
      seasonEffectiveDateInvalid: "生效开始日期必须早于或等于生效结束日期",
      seasonPriorityInvalid: "优先级必须为非负数",
      season: "季节",
      effectiveDates: "生效日期",
      itemsOverridden: "覆盖商品",
      actions: "操作",
      status: "状态",
      loading: "加载中",
      loadingSeasons: "正在加载季节...",
      noSeasons: "未配置补货季节",
      noSeasonsConfigured: "未配置季节。请先创建第一个季节。",
      deleteSeason: "删除季节",
      deleteSeasonConfirm: "确定要删除“{name}”吗？这也会删除所有关联的商品策略。",
      seasonalReorderRules: "季节性补货规则",
      seasonalReorderRulesDescription: "在一个位置管理季节及其按商品的补货覆盖规则。",
      newSeason: "新建季节",
      managePolicies: "管理策略",
      seasonPolicyItemCount: "{count} 个商品",
      seasonalItemPolicies: "季节商品策略",
      seasonalItemPoliciesDescription:
        "为季节设置按商品的补货覆盖值。停用的策略会回退到商品默认值。",
      selectSeason: "选择季节",
      selectItem: "选择商品",
      searchItems: "搜索商品",
      noItemsFound: "未找到商品",
      seasonItemPolicyTitle: "{seasonName} - 商品补货策略",
      seasonItemPolicySubtitle: "{seasonCode} - {effectiveFrom} 至 {effectiveTo}",
      reorderLevel: "补货水位",
      reorderLevelPlaceholder: "例如：50",
      reorderQty: "补货数量",
      reorderQuantityPlaceholder: "例如：100",
      reorderQuantity: "补货数量",
      unit: "单位",
      selectUnit: "选择单位",
      qtyPerUnit: "每单位数量",
      baseReorderLevel: "基础补货水位",
      totalQty: "总数量",
      activeOnCreation: "创建时启用",
      createPolicy: "创建策略",
      searchByItemNameOrCode: "按商品名称或编码搜索...",
      allStatus: "全部状态",
      activeOnly: "仅启用",
      inactiveOnly: "仅停用",
      addPolicy: "添加策略",
      clear: "清除",
      clearFilters: "清除筛选",
      policyResultsCount: "显示 {filtered} / {total} 条策略",
      policyTotalCount: "共 {count} 条策略",
      noMatchingPolicies: "未找到匹配的策略",
      adjustPolicyFilters: "请调整搜索或筛选条件",
      noItemPoliciesDefined: "未定义商品策略",
      addPolicyEmptyHint: "点击上方“添加策略”为此季节创建补货覆盖规则",
      save: "保存",
      edit: "编辑",
      close: "关闭",
      policyRequiredFieldsInvalid: "请填写所有必填字段并输入有效值",
      policyQuantityInvalid: "补货水位必须为非负数，补货数量必须为正数",
      reorderLevelInvalid: "补货水位必须为非负数",
      reorderQuantityInvalid: "补货数量必须为正数",
      policyUpdateFailed: "更新策略失败",
      policyDeleteFailed: "删除策略失败",
      deleteItemPolicyConfirm: "确定要删除此商品策略吗？",
      noPolicies: "未配置季节商品策略",
      deletePolicy: "删除策略",
      seasonCreated: "补货季节已创建",
      seasonCreateFailed: "创建补货季节失败",
      policyCreated: "季节补货策略已创建",
      policyCreateFailed: "创建季节补货策略失败",
      seasonAndItemRequired: "请先选择季节和商品",
    },
    purchasingOverviewPage: {
      title: "概览",
      subtitle: "采购的战略与运营概览",
      allWarehouses: "所有仓库",
      refresh: "刷新",
      warehouseOperations: "仓库运营",
      warehouseOperationsDescription: "实时运营队列与仓容状态",
      footerAutoRefresh: "仪表板会根据不同组件每 2-5 分钟自动刷新。点击刷新可立即更新。",
    },
    purchasingOverviewWidgets: {
      anErrorOccurred: "发生错误",
      notAvailable: "无",
      unknown: "未知",
      unknownSupplier: "未知供应商",
      count: "数量",
      totalValue: "总价值",
      pending: "待处理",
      approved: "已批准",
      rejected: "已拒绝",
      ordered: "已下单",
      submitted: "已提交",
      fulfilled: "已完成",
      cancelled: "已取消",
      partiallyFulfilled: "部分完成",
      pendingDraft: "草稿",
      critical: "严重",
      warning: "警告",
      good: "良好",
      queue: "队列",
      outstandingRequisitionsTitle: "未完成请购",
      outstandingRequisitionsDescription: "等待履行的有效库存请购",
      failedLoadRequisitionsData: "加载请购数据失败",
      noOutstandingRequisitions: "没有未完成请购",
      allStockRequisitionsFulfilled: "所有库存请购均已完成",
      recentRequisitions: "最近请购",
      partial: "部分",
      viewAllRequisitions: "查看所有请购",
      expectedArrivalsThisWeekTitle: "本周预计到货",
      upcomingDeliveriesSchedule: "即将到货时间表",
      failedLoadArrivalsData: "加载到货数据失败",
      noExpectedArrivalsThisWeek: "本周没有预计到货",
      checkBackLaterForUpdates: "稍后回来查看更新",
      totalDeliveries: "总送货数",
      weeklySchedule: "每周计划",
      noDeliveries: "无送货",
      viewAllLoadLists: "查看所有装载单",
      incomingDeliveriesTitle: "到货送货",
      deliveriesLinkedToStockRequisitions: "与库存请购关联的送货",
      failedLoadDeliveriesData: "加载送货数据失败",
      noIncomingDeliveries: "没有到货送货",
      noLoadListsWithLinkedRequisitions: "没有关联请购的装载单",
      deliveries: "送货",
      expectedDeliveries: "预计送货",
      sr: "请购",
      srs: "请购",
      eta: "预计到达",
      viewAllDeliveries: "查看所有送货",
      delayedShipmentsTitle: "延迟发运",
      shipmentsPastEstimatedArrivalDate: "超过预计到达日期的发运",
      failedLoadDelayedShipments: "加载延迟发运失败",
      noDelayedShipments: "没有延迟发运",
      allDeliveriesOnTrack: "所有送货都在按计划进行！",
      criticalDelaysAlert: "{count} 个严重延迟（逾期超过 7 天），需要立即处理。",
      overdueShipments: "逾期发运",
      mostOverdueFirst: "最逾期优先",
      expected: "预计",
      daysLate: "延迟 {count} 天",
      viewAllDelayedShipments: "查看所有延迟发运",
      todaysReceivingQueueTitle: "今日收货队列",
      loadListsArrivedToday: "今日到达的装载单",
      failedLoadReceivingQueue: "加载收货队列失败",
      noItemsInReceivingQueue: "收货队列中没有项目",
      noLoadListsArrivedToday: "今天没有装载单到达",
      toReceive: "待接收",
      arrived: "已到达",
      start: "开始",
      resume: "继续",
      viewAllReceiving: "查看全部收货",
      pendingApprovalsTitle: "待审批",
      grnsAwaitingApproval: "等待确认的收货单",
      failedLoadPendingApprovals: "加载待确认数据失败",
      allCaughtUp: "已全部处理！",
      noGrnsAwaitingApproval: "没有等待确认的收货单",
      overdueGrnsAlert: "{count} 个收货单已等待超过 24 小时",
      awaitingApprovalLabel: "等待确认",
      grns: "收货单",
      loadList: "装载单",
      hoursShort: "{count} 小时",
      overdue: "逾期",
      viewAllGrns: "查看所有收货单",
      warehouseCapacityTitle: "仓库容量",
      spaceUtilizationMetrics: "空间利用率指标",
      failedLoadCapacityData: "加载容量数据失败",
      noCapacityDataAvailable: "没有可用容量数据",
      warehouseAtCapacityAlert: "仓库容量已达到 {value}%。请考虑扩容或优化存储。",
      unconfiguredRackCapacityAlert: "{count} 个可存储库位尚未配置最大容量，因此未计入利用率。",
      overCapacityRackAlert: "{count} 个库位已超过其配置的最大容量。",
      utilization: "利用率",
      occupied: "已占用",
      available: "可用",
      capacityUsed: "已用容量",
      remainingCapacity: "剩余容量",
      configuredRacks: "已配置库位",
      emptyRacks: "空置",
      partialRacks: "部分占用",
      fullRacks: "已满",
      unconfiguredRacks: "未配置",
      spaceRemaining: "剩余空间",
      locationsRemaining: "{count} 个库位",
      recommendations: "建议",
      reviewSlowMovingInventory: "检查滞销库存",
      optimizeBinAssignments: "优化库位分配",
      considerWarehouseExpansion: "考虑扩展仓库",
      damagedItemsThisMonthTitle: "本月损坏商品",
      qualityIssuesAndValueImpact: "质量问题与价值影响",
      failedLoadDamagedItemsData: "加载损坏商品数据失败",
      noDamagedItemsThisMonth: "本月没有损坏商品",
      excellentQualityRecord: "质量记录优秀！",
      highDamageCountDetected: "检测到高损坏数量（{count} 件）。请与供应商检查质量问题。",
      bySupplier: "按供应商",
      byType: "按类型",
      broken: "破损",
      defective: "缺陷",
      missing: "缺失",
      expired: "过期",
      wrongItem: "错误商品",
      other: "其他",
      viewDamageReports: "查看损坏报告",
      activeRequisitionsTitle: "有效请购",
      requisitionStatusBreakdown: "请购状态分布",
      noActiveRequisitions: "没有有效请购",
      totalRequisitions: "请购总数",
      statusDistribution: "状态分布",
      byStatus: "按状态",
      activeContainersTitle: "有效集装箱",
      containersCurrentlyInTransit: "当前在途的集装箱",
      failedLoadContainersData: "加载集装箱数据失败",
      noActiveContainers: "没有有效集装箱",
      allContainersReceived: "所有集装箱均已接收",
      inTransit: "在途",
      trackedContainers: "跟踪中的集装箱",
      overdueLabel: "逾期",
      confirmed: "已确认",
      viewAllContainers: "查看所有集装箱",
    },
    suppliersPage: {
      title: "供应商主数据",
      subtitle: "管理供应商账户和合作关系",
      createSupplier: "创建供应商",
      searchPlaceholder: "搜索供应商...",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      statusActive: "启用",
      statusInactive: "停用",
      statusBlacklisted: "黑名单",
      code: "编码",
      supplier: "供应商",
      contactPerson: "联系人",
      contactInfo: "联系方式",
      location: "位置",
      paymentTerms: "付款条件",
      creditLimit: "信用额度",
      balance: "余额",
      status: "状态",
      actions: "操作",
      loadError: "加载供应商失败。请重试。",
      emptyTitle: "未找到供应商",
      emptyDescription: "创建第一个供应商以开始使用。",
      paymentCod: "货到付款",
      paymentNet7: "7天账期",
      paymentNet15: "15天账期",
      paymentNet30: "30天账期",
      paymentNet45: "45天账期",
      paymentNet60: "60天账期",
      paymentNet90: "90天账期",
      editSupplier: "编辑供应商",
      deleteSupplier: "删除供应商",
      deleteTitle: "删除供应商",
      deleteDescription: "确定要删除 {name} 吗？此操作无法撤销，系统将永久移除此供应商。",
      cancel: "取消",
      deleting: "删除中...",
      delete: "删除",
      deleteSuccess: "供应商删除成功",
      deleteError: "删除供应商失败",
    },
    supplierForm: {
      editTitle: "编辑供应商",
      createTitle: "创建新供应商",
      editDescription: "更新下方供应商信息",
      createDescription: "填写下方供应商信息以创建新供应商",
      generalTab: "基本信息",
      billingTab: "账单地址",
      shippingTab: "收货地址",
      paymentTab: "付款信息",
      bankTab: "银行信息",
      supplierCodeLabel: "供应商编码 *",
      supplierCodePlaceholder: "SUPP-001",
      languageLabel: "语言 *",
      selectLanguage: "选择语言",
      statusLabel: "状态 *",
      selectStatus: "选择状态",
      supplierNameLabel: "供应商名称 *",
      supplierNamePlaceholder: "输入供应商名称",
      contactPersonLabel: "联系人 *",
      contactPersonPlaceholder: "输入联系人姓名",
      emailLabel: "邮箱 *",
      emailPlaceholder: "supplier@email.com",
      phoneLabel: "电话 *",
      phonePlaceholder: "+63-2-8123-4567",
      mobileLabel: "手机",
      mobilePlaceholder: "+63-917-123-4567",
      websiteLabel: "网站",
      websitePlaceholder: "www.supplier.com",
      taxIdLabel: "税号",
      taxIdPlaceholder: "TIN-123-456-789-000",
      billingAddressLabel: "地址 *",
      shippingAddressLabel: "地址",
      addressPlaceholder: "街道地址",
      cityLabel: "城市 *",
      cityPlaceholder: "城市",
      stateLabel: "州/省 *",
      statePlaceholder: "州/省",
      postalCodeLabel: "邮政编码 *",
      postalCodePlaceholder: "邮政编码",
      countryLabel: "国家 *",
      selectCountry: "选择国家",
      sameAsBilling: "与账单地址相同",
      paymentTermsLabel: "付款条件 *",
      selectPaymentTerms: "选择付款条件",
      creditLimitLabel: "信用额度",
      creditLimitPlaceholder: "0.00",
      notesLabel: "备注",
      notesPlaceholder: "关于此供应商的附加说明",
      bankNameLabel: "银行名称",
      bankNamePlaceholder: "银行名称",
      bankAccountNameLabel: "账户名称",
      bankAccountNamePlaceholder: "账户持有人姓名",
      bankAccountNumberLabel: "账号",
      bankAccountNumberPlaceholder: "账号",
      cancel: "取消",
      saving: "保存中...",
      updateAction: "更新供应商",
      createAction: "创建供应商",
      updateSuccess: "供应商更新成功",
      createSuccess: "供应商创建成功",
      updateError: "更新供应商失败",
      createError: "创建供应商失败",
      missingCompanyInfo: "用户公司信息不可用",
      statusActive: "启用",
      statusInactive: "停用",
      statusBlacklisted: "黑名单",
      languageEnglish: "英语",
      languageChinese: "中文",
      paymentCod: "货到付款",
      paymentNet7: "7天账期",
      paymentNet15: "15天账期",
      paymentNet30: "30天账期",
      paymentNet45: "45天账期",
      paymentNet60: "60天账期",
      paymentNet90: "90天账期",
      countryPhilippines: "菲律宾",
      countryUsa: "美国",
      countryChina: "中国",
      countryJapan: "日本",
      countrySingapore: "新加坡",
      countryMalaysia: "马来西亚",
      countryThailand: "泰国",
    },
    supplierValidation: {
      codeRequired: "供应商编码为必填项",
      nameRequired: "供应商名称为必填项",
      contactPersonRequired: "联系人为必填项",
      invalidEmail: "邮箱地址无效",
      phoneRequired: "电话号码为必填项",
      billingAddressRequired: "账单地址为必填项",
      cityRequired: "城市为必填项",
      stateRequired: "州/省为必填项",
      postalCodeRequired: "邮政编码为必填项",
      countryRequired: "国家为必填项",
      creditLimitMin: "信用额度必须大于或等于零",
    },
    stockRequisitionsPage: {
      title: "库存请购",
      subtitle: "管理供应商库存请购",
      createAction: "创建库存请购",
      searchPlaceholder: "按请购单号或备注搜索...",
      statusPlaceholder: "状态",
      supplierPlaceholder: "供应商",
      allStatus: "所有状态",
      allSuppliers: "所有供应商",
      draft: "草稿",
      submitted: "已提交",
      partiallyFulfilled: "部分完成",
      fulfilled: "已完成",
      cancelled: "已取消",
      srNumber: "请购单号",
      supplier: "供应商",
      requisitionDate: "请购日期",
      requiredBy: "需求日期",
      totalAmount: "总金额",
      status: "状态",
      createdBy: "创建人",
      actions: "操作",
      loadError: "加载库存请购失败。请重试。",
      emptyTitle: "未找到库存请购",
      emptyDescription: "创建第一张库存请购以开始使用。",
      filters: "筛选",
      clearAllFilters: "清除所有筛选",
      moreActions: "更多操作",
      view: "查看",
      edit: "编辑",
      send: "发送",
      print: "打印",
      printSuccess: "打印预览已打开",
      printError: "打印库存请购失败",
      delete: "删除",
      sendTitle: "发送库存请购",
      sendDescription: "确定要发送此库存请购吗？发送后将无法编辑。",
      sending: "发送中...",
      submitSuccess: "库存请购提交成功",
      submitError: "提交库存请购失败",
      deleteTitle: "删除库存请购",
      deleteDescription: "确定要删除 {number} 吗？此操作无法撤销，系统将永久移除此库存请购。",
      cancel: "取消",
      cancelTitle: "取消库存请购",
      cancelDescription: "确定要取消此库存请购吗？此操作无法撤销。",
      cancelling: "取消中...",
      cancelSuccess: "库存请购取消成功",
      cancelError: "取消库存请购失败",
      deleting: "删除中...",
      deleteSuccess: "库存请购删除成功",
      deleteError: "删除库存请购失败",
      unknownSupplier: "未知供应商",
      unknownItem: "未知商品",
      na: "无",
      noValue: "--",
    },
    purchaseOnOrderPage: {
      title: "在订商品",
      subtitle: "查看供应商尚未交付的商品",
      searchPlaceholder: "搜索供应商、请购单号、商品编码或商品名称...",
      supplierPlaceholder: "供应商",
      allSuppliers: "所有供应商",
      searchSupplier: "搜索供应商...",
      noSuppliersFound: "未找到供应商",
      loadingSuppliers: "正在加载供应商...",
      clearSupplier: "清除供应商筛选",
      statusPanelLabel: "交付状态",
      awaitingDelivery: "等待交付",
      partiallyReceived: "部分收货",
      supplier: "供应商",
      srNumber: "请购单号",
      item: "商品",
      ordered: "订购",
      received: "已收",
      outstanding: "未交付",
      expectedDelivery: "预计交付",
      expectedFrom: "预计交付开始日期",
      expectedTo: "预计交付结束日期",
      actions: "操作",
      view: "查看",
      loadError: "加载在订商品失败。请重试。",
      emptyTitle: "未找到在订商品",
      emptyAwaitingDeliveryDescription: "提交库存请购后，等待交付的商品将显示在此处。",
      emptyPartiallyReceivedDescription: "请购数量部分收货后，相关商品将显示在此处。",
      noValue: "--",
    },
    stockRequisitionPage: {
      createTitle: "新建库存请购",
      createDescription: "向供应商申请库存。保存时会分配请购单号。",
      editTitle: "编辑 {code}",
      editDescription: "保存后更改生效。",
      viewDescription: "向 {supplier} 请购",
      loading: "正在加载库存请购...",
      loadError: "加载库存请购失败。",
      notFound: "未找到库存请购。",
      notEditable: "此库存请购无法编辑。只有草稿状态的请购可以修改，且仅限拥有编辑权限的用户。",
      viewStockRequisition: "查看库存请购",
      backToStockRequisitions: "返回库存请购",
      statusDraft: "草稿",
      statusSubmitted: "已提交",
      statusPartiallyFulfilled: "部分完成",
      statusFulfilled: "已完成",
      statusCancelled: "已取消",
      requestTitle: "请购信息",
      requestDescription: "向哪个供应商订货，以及何时需要这批库存。",
      notesTitle: "备注",
      notesDescription: "供应商或团队需要了解的事项。",
      notesPlaceholder: "送货说明、包装要求、替代品...",
      itemsTitle: "商品",
      supplier: "供应商",
      selectSupplier: "选择供应商",
      searchSupplier: "搜索供应商",
      noSupplierFound: "未找到供应商。",
      loadingSuppliers: "正在加载供应商...",
      businessUnit: "业务单元",
      requisitionDate: "请购日期",
      requiredByDate: "需求日期",
      notProvided: "未提供",
      noItemsTitle: "尚无商品",
      noItemsDescription: "请通过上方的新增商品行至少添加一个商品。",
      noItemsViewDescription: "此库存请购没有商品。",
      mixedCurrencyNotAllowed: "库存请购不能混用币种。请按币种分别创建请购。",
      lineItemsRequired: "保存前请至少添加一个商品。",
      duplicatePackSaveError: "请先移除重复的包装规格，再保存。",
      packUnavailable: "某个包装规格已不可用。请移除该行并添加有效的包装规格。",
      supplierUnavailable: "此供应商已不可用。请选择其他供应商后重试。",
      invalidSaveRequest: "请检查请购单的日期、数量和成本后，再尝试保存。",
      summaryTitle: "摘要",
      summaryStatus: "状态",
      summarySupplier: "供应商",
      summaryRequested: "请购日期",
      summaryRequiredBy: "需求日期",
      summaryItems: "商品",
      total: "合计",
      unsavedChanges: "有未保存的更改",
      createAction: "创建库存请购",
      saveChanges: "保存更改",
      saving: "保存中...",
      cancel: "取消",
      discardChanges: "放弃更改",
      createNote: "保存为草稿。准备好后再发送给供应商。",
      pendingEntryNote: "新增商品中的商品尚未添加，不会被保存。",
      createdBy: "由 {name} 创建 · {date}",
      createSuccess: "库存请购已创建",
      updateSuccess: "库存请购已更新",
      saveError: "保存库存请购失败",
      noValue: "--",
      edit: "编辑",
      send: "发送",
      sendHint: "发送后将无法再编辑。",
      print: "打印",
      downloadPdf: "下载 PDF",
      sendTitle: "发送库存请购",
      sendDescription: "确定要发送此库存请购吗？发送后将无法编辑。",
      sending: "发送中...",
      submitSuccess: "库存请购已发送",
      submitError: "发送库存请购失败",
      pdfSuccess: "PDF 下载成功",
      pdfError: "生成 PDF 失败",
      printSuccess: "打印预览已打开",
      printError: "打印库存请购失败",
      unknownSupplier: "未知供应商",
      unknownItem: "未知商品",
      na: "无",
    },
    documentLines: {
      itemsTitle: "商品",
      newItemTitle: "新增商品",
      newItemHint: "单位成本按基本单位计 · 按 <kbd>Enter</kbd> 添加该行",
      item: "商品",
      searchItem: "按编码或名称搜索商品...",
      noItemFound: "未找到商品。",
      loadingItems: "正在加载商品...",
      unit: "单位",
      selectUnit: "选择商品",
      qtyPerUnit: "每{unit} {qty}",
      qty: "数量",
      totalQty: "总数量",
      receivedQty: "已收货",
      damagedQty: "损坏",
      shortageQty: "短缺",
      fulfilledQty: "已完成",
      outstandingQty: "未完成",
      unitCost: "单位成本",
      lineTotal: "行合计",
      actions: "操作",
      addLine: "添加",
      lineAdded: "已添加 {code}",
      removeLine: "移除 {code}",
      notSaved: "未保存",
      total: "合计",
      itemRequired: "请选择要添加的商品。",
      duplicatePackNotAllowed: "{code} 已添加 {unit} 规格。请选择其他包装规格，或移除已有行。",
      unitRequired: "请选择有效单位；如果没有可用单位，请选择其他商品。",
      quantityRequired: "请输入大于零且最多两位小数的数量。",
      unitCostRequired: "请输入大于或等于零的单位成本。",
      noValue: "--",
      batch: "批次",
      autoBatch: "自动（先进先出）",
      deliveredQty: "已交付",
      newItemHintQuantityOnly: "按 <kbd>Enter</kbd> 添加该行",
    },
    stockRequisitionValidation: {
      supplierRequired: "供应商为必填项",
      requisitionDateRequired: "请购日期为必填项",
    },
    purchaseOrdersPage: {
      title: "采购订单",
      subtitle: "管理供应商采购订单",
      createAction: "创建采购订单",
      searchPlaceholder: "搜索采购订单...",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      draft: "草稿",
      submitted: "已提交",
      approved: "已批准",
      inTransit: "在途",
      partiallyReceived: "部分收货",
      received: "已收货",
      cancelled: "已取消",
      loadError: "加载采购订单失败。请重试。",
      emptyTitle: "未找到采购订单",
      emptyDescription: "创建第一张采购订单以开始使用。",
      poNumber: "采购单号",
      supplier: "供应商",
      orderDate: "下单日期",
      expectedDelivery: "预计到货",
      status: "状态",
      totalAmount: "总金额",
      actions: "操作",
      view: "查看",
      edit: "编辑",
      submit: "提交",
      approve: "批准",
      cancel: "取消",
      delete: "删除",
      receiveGoods: "收货",
      complete: "完成",
      submitTitle: "提交采购订单",
      submitDescription: "确定要提交 {code} 吗？提交后，订单需要审批后才能处理。",
      submitting: "提交中...",
      approveTitle: "批准采购订单",
      approveDescription: "确定要批准 {code} 吗？批准后，订单即可处理并收货。",
      approving: "批准中...",
      cancelTitle: "取消采购订单",
      cancelDescription: "确定要取消 {code} 吗？此操作无法撤销，订单将被标记为已取消。",
      goBack: "返回",
      cancelling: "取消中...",
      cancelOrder: "取消订单",
      completeTitle: "完成采购订单",
      completeDescription: "将 {code} 标记为已收货？即使部分收货，这也会关闭订单。",
      completing: "完成中...",
      deleteTitle: "删除采购订单",
      deleteDescription: "确定要删除 {code} 吗？此操作无法撤销，系统将永久移除此订单。",
      deleting: "删除中...",
      submitSuccess: "采购订单提交成功",
      submitError: "提交采购订单失败",
      approveSuccess: "采购订单批准成功",
      approveError: "批准采购订单失败",
      cancelSuccess: "采购订单取消成功",
      cancelError: "取消采购订单失败",
      completeSuccess: "采购订单已标记为收货完成",
      completeError: "完成采购订单失败",
      deleteSuccess: "采购订单删除成功",
      deleteError: "删除采购订单失败",
    },
    purchaseOrderForm: {
      editTitle: "编辑采购订单",
      createTitle: "创建新采购订单",
      editDescription: "更新采购订单详情和行项目。",
      createDescription: "填写采购订单详情并添加行项目。",
      generalTab: "基本信息",
      itemsTab: "行项目（{count}）",
      notesTab: "备注",
      generalTabError: "请填写“基本信息”标签中的所有必填字段",
      supplierLabel: "供应商 *",
      selectSupplier: "选择供应商",
      orderDateLabel: "下单日期 *",
      expectedDeliveryDateLabel: "预计到货日期 *",
      deliveryAddressTitle: "收货地址",
      streetAddressLabel: "街道地址 *",
      streetAddressPlaceholder: "街道地址",
      cityLabel: "城市 *",
      cityPlaceholder: "城市",
      stateLabel: "州/省 *",
      statePlaceholder: "州/省",
      postalCodeLabel: "邮政编码 *",
      postalCodePlaceholder: "邮政编码",
      countryLabel: "国家 *",
      countryPlaceholder: "国家",
      lineItemsTitle: "行项目",
      lineItemsDescription: "管理此订单中要采购的商品",
      addItem: "添加商品",
      noItemsTitle: "尚未添加商品。",
      noItemsDescription: "点击“添加商品”开始。",
      item: "商品",
      qty: "数量",
      unit: "单位",
      rate: "单价",
      discount: "折扣 %",
      tax: "税 %",
      total: "合计",
      actions: "操作",
      totalsTitle: "汇总",
      subtotal: "小计：",
      discountAmount: "折扣：",
      taxAmount: "税额：",
      totalAmount: "总计：",
      internalNotes: "内部备注",
      cancel: "取消",
      saving: "保存中...",
      updateAction: "更新采购订单",
      createAction: "创建采购订单",
      lineItemsRequired: "请至少添加一个行项目",
      updateSuccess: "采购订单更新成功",
      createSuccess: "采购订单创建成功",
      updateError: "更新采购订单失败",
      createError: "创建采购订单失败",
      noUnit: "—",
    },
    purchaseOrderLineItemDialog: {
      editTitle: "编辑行项目",
      createTitle: "添加行项目",
      editDescription: "更新行项目详情。",
      createDescription: "填写新行项目的详细信息。",
      itemLabel: "商品 *",
      selectItem: "选择商品",
      searchItem: "搜索商品...",
      searchByCodeOrName: "按编码或名称搜索...",
      noItemFound: "未找到商品。",
      onHand: "现有库存",
      available: "可用库存",
      quantityLabel: "数量 *",
      rateLabel: "单价 *",
      discountLabel: "折扣 %",
      taxLabel: "税 %",
      subtotal: "小计：",
      discount: "折扣：",
      tax: "税额：",
      lineTotal: "行合计：",
      cancel: "取消",
      updateAction: "更新商品",
      createAction: "添加商品",
    },
    purchaseOrderViewDialog: {
      title: "采购订单详情",
      orderCode: "采购单 #{code}",
      supplierInformation: "供应商信息",
      name: "名称：",
      code: "编码：",
      email: "邮箱：",
      phone: "电话：",
      orderDetails: "订单详情",
      orderDate: "下单日期：",
      expectedDelivery: "预计到货：",
      approvedOn: "批准日期：",
      na: "无",
      deliveryAddress: "收货地址",
      lineItems: "行项目",
      item: "商品",
      quantity: "数量",
      unit: "单位",
      rate: "单价",
      discount: "折扣",
      tax: "税",
      total: "合计",
      received: "已收货",
      subtotal: "小计：",
      taxAmount: "税额：",
      discountAmount: "折扣：",
      totalAmount: "总计：",
      notes: "备注",
      goodsReceived: "已收货物（{count}）",
      receivedOn: "收货日期 {date}",
      atWarehouse: "，仓库 {warehouse}",
      supplierInvoice: "供应商发票：{number}",
      supplierInvoiceWithDate: "供应商发票：{number}（{date}）",
      ordered: "订购",
      close: "关闭",
      print: "打印",
      draft: "草稿",
      submitted: "已提交",
      approved: "已批准",
      inTransit: "在途",
      partiallyReceived: "部分收货",
      receivedStatus: "已收货",
      cancelled: "已取消",
      noUnit: "—",
    },
    receiveGoodsDialog: {
      title: "收货",
      description: "接收采购订单 {code} 的商品",
      supplier: "供应商",
      orderDate: "下单日期",
      expectedDelivery: "预计到货",
      status: "状态",
      warehouseLabel: "仓库 *",
      selectWarehouse: "选择仓库",
      locationLabel: "库位",
      selectLocation: "选择库位",
      selectWarehouseFirst: "请先选择仓库",
      receiptDateLabel: "收货日期 *",
      supplierInvoiceNumberLabel: "供应商发票号",
      supplierInvoiceNumberPlaceholder: "INV-001",
      supplierInvoiceDateLabel: "供应商发票日期",
      batchLabel: "批次",
      batchPlaceholder: "批次参考",
      itemsToReceive: "待收货商品",
      item: "商品",
      ordered: "已订购",
      alreadyReceived: "已收货",
      remaining: "剩余",
      receiveNow: "本次收货 *",
      notesLabel: "备注",
      notesPlaceholder: "关于本次收货的备注...",
      fixErrors: "请修复以下错误：",
      itemError: "商品 {index}: {message}",
      receiveAction: "收货",
      receiving: "收货中...",
      cancel: "取消",
      lineItemRequired: "请至少为一个商品输入收货数量",
      success: "收货成功！库存已更新。",
      error: "收货失败",
      draft: "草稿",
      submitted: "已提交",
      approved: "已批准",
      inTransit: "在途",
      partiallyReceived: "部分收货",
      received: "已收货",
      cancelled: "已取消",
    },
    purchaseOrderValidation: {
      supplierRequired: "供应商为必填项",
      orderDateRequired: "下单日期为必填项",
      expectedDeliveryDateRequired: "预计到货日期为必填项",
      deliveryAddressRequired: "收货地址为必填项",
      cityRequired: "城市为必填项",
      stateRequired: "州/省为必填项",
      countryRequired: "国家为必填项",
      postalCodeRequired: "邮政编码为必填项",
      itemRequired: "商品为必填项",
      quantityMin: "数量必须大于 0",
      rateMin: "单价不能为负数",
      uomRequired: "计量单位为必填项",
      warehouseRequired: "仓库为必填项",
      receiptDateRequired: "收货日期为必填项",
      quantityNonNegative: "数量不能为负数",
    },
    purchaseReceiptsPage: {
      title: "采购收货",
      subtitle: "接收并管理来自采购订单的到货商品",
      searchPlaceholder: "搜索收货单...",
      statusPlaceholder: "状态",
      allStatus: "所有状态",
      draft: "草稿",
      received: "已收货",
      cancelled: "已取消",
      receiptCode: "收货单号",
      purchaseOrder: "采购订单",
      supplier: "供应商",
      warehouse: "仓库",
      batch: "批次",
      receiptDate: "收货日期",
      totalValue: "总价值",
      status: "状态",
      actions: "操作",
      loadError: "加载采购收货失败。请重试。",
      emptyTitle: "未找到采购收货",
      emptyDescription: "从已批准的采购订单收货以开始使用。",
      batchPrefix: "批次：{batch}",
      noValue: "--",
      view: "查看",
      delete: "删除",
      deleteTitle: "删除收货单",
      deleteDescription: "确定要删除 {code} 吗？此操作无法撤销，系统将永久移除此收货单。",
      cancel: "取消",
      deleting: "删除中...",
      deleteSuccess: "收货单删除成功",
      deleteError: "删除收货单失败",
    },
    purchaseReceiptViewDialog: {
      title: "采购收货详情",
      receiptCode: "收货单 #{code}",
      supplierInformation: "供应商信息",
      name: "名称：",
      code: "编码：",
      receiptDetails: "收货详情",
      purchaseOrder: "采购订单：",
      receiptDate: "收货日期：",
      batch: "批次：",
      warehouse: "仓库：",
      supplierInvoice: "供应商发票",
      invoiceNumber: "发票号：",
      invoiceDate: "发票日期：",
      receivedItems: "已收货商品",
      item: "商品",
      ordered: "订购",
      received: "已收货",
      unit: "单位",
      rate: "单价",
      totalValue: "总价值",
      notes: "备注",
      close: "关闭",
      print: "打印收货单",
      draft: "草稿",
      receivedStatus: "已收货",
      cancelled: "已取消",
      noUnit: "—",
      noValue: "—",
    },
    purchaseReceiptDetailPage: {
      receiptNotFound: "未找到收货单",
      receiptNotFoundDescription: "您要查找的收货单不存在。",
      goodsReceiptDetails: "收货单详情",
      print: "打印",
      export: "导出",
      receiptInformation: "收货信息",
      receiptId: "收货单号",
      status: "状态",
      purchaseOrder: "采购订单",
      receivedBy: "收货人",
      receiptDate: "收货日期",
      deliveryDate: "到货日期",
      batch: "批次",
      warehouse: "仓库",
      notes: "备注",
      supplierInformation: "供应商信息",
      supplierName: "供应商名称",
      supplierCode: "供应商编码",
      address: "地址",
      contact: "联系方式",
      totalItems: "项目总数",
      orderedQuantity: "订购数量",
      receivedQuantity: "收货数量",
      ofTotal: "占总数",
      totalValue: "总价值",
      receiptItems: "收货项目",
      receiptItemsDescription: "此收货单包含的项目",
      productCode: "产品编码",
      productName: "产品名称",
      orderedQty: "订购数量",
      receivedQty: "收货数量",
      unit: "单位",
      unitPrice: "单价",
      totalPrice: "总价",
      completed: "已完成",
      partial: "部分收货",
      pending: "待处理",
      received: "已收货",
      noValue: "—",
    },
    expiredBatchesReport: {
      title: "过期批次",
      description: "到期日期早于所选日期且仍有现存库存的批次，不包含已耗尽批次。",
      asOf: "到期日期早于",
      groupBy: "分组方式",
      item: "商品",
      batch: "批次",
      warehouse: "仓库",
      category: "类别",
      expiration: "到期日期",
      daysExpired: "过期天数",
      onHand: "现存数量",
      reserved: "预留数量",
      available: "可用数量",
      unit: "单位",
      summary: "{date} 之前到期的批次：{count} 个",
      empty: "没有符合筛选条件且仍有库存的过期批次。",
      loadError: "无法加载报表。请检查日期后重试。",
      tooLarge: "此 PDF 超过 500 条批次记录。请缩小商品、仓库或类别范围。",
      itemSubtotal: "商品小计",
      batchSubtotal: "批次小计",
      generatedAt: "生成时间",
    },
    inventoryBoxCountReport: {
      category: "类别",
      businessUnit: "业务单元",
      allBusinessUnits: "所有可访问的业务单元",
      businessUnitsLoadError: "无法加载业务单元。",
      retryBusinessUnits: "重试加载业务单元",
      calculationUnit: "单位",
      unitNameWithCode: "{name}（{code}）",
      selectCalculationUnit: "选择单位",
      searchCalculationUnits: "按单位名称或代码搜索",
      noCalculationUnits: "没有匹配的单位。",
      loadingCalculationUnits: "正在加载单位…",
      calculationUnitsLoadError: "无法加载单位。",
      retryCalculationUnits: "重试加载单位",
      generatedAtLine: "生成时间：{date}",
      sortedByItemName: "按商品名称排序",
      totalFullPackingUnits: "{kind, select, box {整箱总数} other {完整 {code} 总数}}",
      reportedItems: "报表商品数",
      excludedItems:
        "{kind, select, box {排除 · 未设定装箱数量} other {排除 · 未设定 {code} 包装数量}}",
      fullPackingUnitsNote:
        "{kind, select, box {各商品的现存数量除以该商品最大的有效装箱数量后向下取整，得出整箱数。余数为散件数量。} other {各商品的现存数量除以该商品最大的有效每 {code} 数量后向下取整，得出完整包装数。余数为散件数量。}}",
      item: "商品",
      onHand: "现存数量",
      qtyPerPackingUnit: "{kind, select, box {每箱数量} other {每 {code} 数量}}",
      looseUnits: "散件数量",
      empty:
        "{kind, select, box {此类别下没有商品设有有效装箱数量。} other {此类别下没有商品设有有效 {code} 包装数量。}}",
      tooLarge: "该报表超出 PDF 的 5,000 个商品上限。请选择商品较少的类别。",
      categoryNotFound: "此类别不可用。请选择其他类别后重试。",
      packingUnitNotFound: "此单位不可用。请选择其他单位后重试。",
      forbidden: "您没有此业务单元的报表查看权限。请选择可访问的业务单元。",
      invalidFilters: "请检查类别、业务单元和所选单位后重试。",
      previewTimeout: "生成 PDF 超时。请重试或选择商品较少的类别。",
      loadError: "无法生成按单位统计库存报表。请重试。",
      cancelPreview: "取消预览",
    },
    reportsPage: {
      expiredBatchesName: "过期批次",
      expiredBatchesDescription: "按商品或批次分组查看仍有库存的过期批次。",
      expiredBatchesValue: "识别需审核和处理的过期库存。",
      title: "报表目录",
      subtitle: "面向商业智能和运营洞察的综合报表套件",
      totalReports: "报表总数",
      totalReportsDescription: "共 {count} 个分类",
      availableNow: "当前可用",
      availableNowDescription: "可立即使用",
      comingSoon: "即将推出",
      comingSoonDescription: "已纳入路线图",
      searchPlaceholder: "搜索报表...",
      allReports: "全部报表",
      available: "可用",
      inDevelopment: "开发中",
      openReport: "打开报表",
      generate: "生成",
      preview: "预览",
      cancel: "取消",
      print: "打印",
      downloadPdf: "下载 PDF",
      reportSettings: "报表设置",
      pdfPreview: "PDF 预览",
      previewRowCount: "可预览 {count} 行数据",
      generatedAt: "生成时间",
      loadingReportData: "正在加载报表数据...",
      previewPlaceholder: "设置报表筛选条件后，点击“预览”生成 PDF。",
      generatingPreview: "正在生成 PDF 预览...",
      previewDialogTitle: "预览 {report}",
      previewDialogDescription: "设置报表筛选条件，然后在导出或打印前预览生成的 PDF。",
      previewFrameTitle: "{report} PDF 预览",
      valueLabel: "价值",
      noReportsFound: "未找到报表",
      noReportsFoundDescription: "请尝试调整搜索条件",
      roadmapTitle: "报表开发路线图",
      roadmapDescription:
        "我们正在持续扩展报表能力。标记为“即将推出”的报表将根据业务影响确定优先级，并在未来 12 到 15 个月内分阶段交付。关键和高优先级报表将优先实现。",
      inventoryName: "库存与仓储",
      inventoryDescription: "优化库存水平、减少浪费并提升仓库效率",
      stockReportsName: "库存报表",
      stockReportsDescription: "提供完整库存指标的库存流动与估值分析",
      stockReportsValue: "完整库存可视化",
      stockAgingName: "库存库龄报表",
      stockAgingDescription: "识别滞销和呆滞库存，优化营运资金",
      stockAgingValue: "减少 15-25% 呆滞库存",
      inventoryReportName: "库存报表",
      inventoryReportDescription: "按商品、分类、状态和仓库查看库存余额",
      inventoryReportValue: "掌握现有、已分配和可用仓库库存的运营可视化",
      inventoryBoxCountName: "按单位统计库存",
      inventoryBoxCountDescription: "按商品类别、业务单元和所选单位统计现存库存的完整包装数。",
      inventoryBoxCountValue: "按所选单位中各商品的最大包装数量查看完整包装数和散件数量。",
      fastMovingProductsName: "畅销商品",
      fastMovingProductsDescription: "按所选期间的销售速度、销售数量和收入排行商品",
      fastMovingProductsValue: "提升补货重点和需求可视化",
      slowMovingProductsName: "滞销商品",
      slowMovingProductsDescription: "识别所选期间内销售低或零销售的有库存商品",
      slowMovingProductsValue: "减少呆滞库存和营运资金占用",
      stockTurnoverName: "库存周转报表",
      stockTurnoverDescription: "衡量库存效率并识别资金利用机会",
      stockTurnoverValue: "现金流改善 10-15%",
      reorderAnalysisName: "补货点分析",
      reorderAnalysisDescription: "优化补货水平，防止缺货并减少过量库存",
      reorderAnalysisValue: "缺货减少 30-50%",
      warehouseUtilizationName: "仓库空间利用率",
      warehouseUtilizationDescription: "优化仓库布局、容量规划和拣货效率",
      warehouseUtilizationValue: "拣货效率提升 15-20%",
      stockVarianceName: "库存差异报表（循环盘点）",
      stockVarianceDescription: "跟踪系统库存与实物库存准确率，识别损耗",
      stockVarianceValue: "库存准确率达到 95%+",
      batchTraceabilityName: "批次/序列追溯",
      batchTraceabilityDescription: "用于召回、质量控制和合规的完整追溯",
      batchTraceabilityValue: "质量控制与法规合规关键能力",
      itemLocationBatchName: "商品库位（库位 + 批次）",
      itemLocationBatchDescription: "按仓库库位和批次查看精确库存余额，含库位批次 SKU",
      itemLocationBatchValue: "为拣货、上架和批次管理提供运营可视化",
      financialName: "财务与盈利能力",
      financialDescription: "完整财务报表与盈利能力分析",
      plStatementName: "损益表",
      plStatementDescription: "展示盈利能力的标准财务表现报表",
      plStatementValue: "核心财务报表需求",
      balanceSheetName: "资产负债表",
      balanceSheetDescription: "展示资产、负债和权益的财务状况快照",
      balanceSheetValue: "评估财务健康状况",
      cashFlowName: "现金流量表",
      cashFlowDescription: "跟踪现金流动与流动性管理",
      cashFlowValue: "支持流动性管理和融资规划",
      customerLedgerName: "客户台账",
      customerLedgerDescription: "包含发票、付款、POS 活动和运行余额的客户账户报表",
      customerLedgerValue: "准确掌握客户余额和催收情况",
      arAgingName: "应收账款账龄",
      arAgingDescription: "跟踪客户付款表现并管理催收",
      arAgingValue: "DSO 降低 20-30%",
      apAgingName: "应付账款账龄",
      apAgingDescription: "管理供应商付款义务并优化付款时机",
      apAgingValue: "营运资金改善 5-10%",
      salesProfitabilityName: "销售盈利能力报表",
      salesProfitabilityDescription: "按发票、客户、商品和员工分析真实利润",
      salesProfitabilityValue: "整体利润率提升 15-25%",
      cogsAnalysisName: "销售成本分析报表",
      cogsAnalysisDescription: "详细销售成本拆解和差异分析",
      cogsAnalysisValue: "更好的成本控制和定价决策",
      purchasingName: "采购与供应商",
      purchasingDescription: "供应商绩效跟踪与采购优化",
      supplierScorecardName: "供应商绩效记分卡",
      supplierScorecardDescription: "评估供应商可靠性与绩效，改进采购来源",
      supplierScorecardValue: "供应商可靠性提升 10-20%",
      poVarianceName: "采购订单与收货差异",
      poVarianceDescription: "跟踪订单履约准确率和价格合规性",
      poVarianceValue: "提升供应商责任约束",
      supplierSpendName: "供应商支出分析",
      supplierSpendDescription: "理解采购模式并优化供应商关系",
      supplierSpendValue: "采购成本降低 5-15%",
      priceVarianceName: "采购价格差异",
      priceVarianceDescription: "监控成本变化并控制采购预算",
      priceVarianceValue: "成本控制与预算管理",
      shipmentsReportName: "到货运输报表",
      shipmentsReportDescription: "按即将到达、运输中和已到达状态跟踪采购入库运输",
      shipmentsReportValue: "实时掌握供应商到货运输状态",
      operationsName: "运营与物流",
      operationsDescription: "运营效率与交付绩效指标",
      deliveryPerformanceName: "交付绩效",
      deliveryPerformanceDescription: "监控物流效率与交付可靠性",
      deliveryPerformanceValue: "交付绩效提升 20-35%",
      pickingEfficiencyName: "拣货效率报表",
      pickingEfficiencyDescription: "衡量仓库拣货生产率与准确率",
      pickingEfficiencyValue: "拣货生产率提升 25-40%",
      stockTransferName: "库存调拨分析",
      stockTransferDescription: "分析跨仓调拨并优化备货水平",
      stockTransferValue: "跨仓调拨减少 20-40%",
      transformationEfficiencyName: "转换效率",
      transformationEfficiencyDescription: "监控制造/加工运营并优化产出率",
      transformationEfficiencyValue: "产出率提升 10-25%",
      rtsAnalysisName: "退供应商分析",
      rtsAnalysisDescription: "跟踪质量问题并管理供应商责任",
      rtsAnalysisValue: "提升供应商质量",
      executiveName: "高管仪表板",
      executiveDescription: "高层业务概览与战略洞察",
      executiveSummaryName: "高管摘要仪表板",
      executiveSummaryDescription: "为管理决策提供的一页式业务概览",
      executiveSummaryValue: "加速高层决策",
      periodComparisonName: "期间对比分析",
      periodComparisonDescription: "跟踪业务增长并识别趋势",
      periodComparisonValue: "洞察业务发展轨迹",
      budgetActualName: "预算与实际报表",
      budgetActualDescription: "通过预算跟踪实现财务规划与控制",
      budgetActualValue: "强化财务纪律和控制",
      auditName: "审计与合规",
      auditDescription: "系统活动跟踪与合规报表",
      auditTrailName: "审计追踪报表",
      auditTrailDescription: "跟踪所有系统变更，用于安全、合规和调查",
      auditTrailValue: "安全监控与合规",
      documentStatusName: "单据状态跟踪",
      documentStatusDescription: "监控单据流程合规并识别瓶颈",
      documentStatusValue: "提升流程效率",
      userActivityName: "用户活动报表",
      userActivityDescription: "监控系统使用情况，用于许可优化与安全",
      userActivityValue: "许可优化与安全",
      predictiveName: "预测分析",
      predictiveDescription: "支持战略决策的预测与情景规划",
      demandForecastName: "需求预测报表",
      demandForecastDescription: "预测未来销售以支持主动库存规划",
      demandForecastValue: "库存优化提升 20-30%",
      whatIfName: "假设分析工具",
      whatIfDescription: "情景规划与战略决策支持",
      whatIfValue: "支持战略决策",
    },
    stockReportsPage: {
      title: "库存报表",
      subtitle: "用于库存流动和估值分析的综合库存报表",
      movementTab: "库存流动",
      valuationTab: "库存估值",
      filters: "筛选条件",
      startDate: "开始日期",
      endDate: "结束日期",
      groupBy: "分组方式",
      warehouse: "仓库",
      item: "商品",
      itemSearch: "商品搜索",
      category: "分类",
      allWarehouses: "所有仓库",
      allCategories: "所有分类",
      searchPlaceholder: "搜索商品编码、商品名称、SKU 或批次...",
      byItem: "按商品",
      byWarehouse: "按仓库",
      byItemWarehouse: "按商品与仓库",
      byCategory: "按分类",
      totalIn: "入库总量",
      totalOut: "出库总量",
      netMovement: "净流动",
      transactions: "交易数",
      periodComparison: "期间对比",
      movementDetails: "流动明细",
      noMovements: "所选期间未找到流动数据",
      inQty: "入库数量",
      outQty: "出库数量",
      net: "净额",
      inValue: "入库金额",
      outValue: "出库金额",
      netValue: "净金额",
      totalStockValue: "库存总价值",
      currentValuation: "当前估值",
      totalQtyOnHand: "现有总数量",
      activeLines: "有效库存行",
      avgUnitCost: "平均单位成本",
      weightedAverage: "加权平均",
      totalGroups: "分组总数",
      groupedView: "分组视图数量",
      valuationDetails: "估值明细",
      noValuation: "所选筛选条件下未找到估值数据",
      qtyOnHand: "现有数量",
      unitCost: "单位成本",
      totalValue: "总价值",
      lines: "行",
      items: "商品",
      warehouses: "仓库",
      loadError: "加载库存报表数据失败。",
    },
    inventoryReportPage: {
      title: "库存报表",
      subtitle: "在当前业务单元范围内，按商品、分类、状态和仓库查看库存余额。",
      filters: "筛选条件",
      warehouse: "仓库",
      selectWarehouse: "选择仓库",
      category: "分类",
      stockStatus: "库存状态",
      allWarehouses: "所有仓库",
      allCategories: "所有分类",
      allStatuses: "所有状态",
      rowsPerPage: "每页行数",
      sortBy: "排序字段",
      sortOrder: "排序方向",
      ascending: "升序",
      descending: "降序",
      inventoryRows: "库存行",
      inventoryRowsDescription: "匹配的商品-仓库库存余额。",
      qtyOnHand: "现有数量",
      qtyReserved: "已分配",
      qtyAvailable: "可用",
      availableDescription: "当前页可用数量。",
      currentPageScope: "当前页合计。",
      stockValue: "库存价值",
      inventoryDetails: "库存明细",
      item: "商品",
      uom: "计量单位",
      status: "状态",
      unitCost: "单位成本",
      updatedAt: "更新时间",
      on_hand: "现有",
      available: "可用",
      allocated: "已分配",
      zero: "零库存",
      onHandStatus: "现有",
      availableStatus: "可用",
      allocatedStatus: "已分配",
      zeroStatus: "零库存",
      noRows: "所选筛选条件下未找到库存余额。",
      pageOfTotal: "第 {page} / {totalPages} 页 • 共 {total} 行",
      previous: "上一页",
      next: "下一页",
      noValue: "--",
      unknown: "未知",
      reset: "重置",
      loadError: "加载库存报表失败。",
      exportPdf: "导出 PDF",
      exportingPdf: "正在导出 PDF...",
      generatedAt: "生成时间",
    },
    stockAgingReportPage: {
      title: "库存库龄报表",
      subtitle: "在当前业务单元范围内，按精确仓库库位和批次识别老化库存。",
      filters: "筛选条件",
      warehouse: "仓库",
      item: "商品",
      category: "分类",
      allWarehouses: "所有仓库",
      allItems: "所有商品",
      allCategories: "所有分类",
      exportPdf: "导出 PDF",
      exportingPdf: "正在导出 PDF...",
      generatedAt: "生成时间",
      ageBucket: "库龄区间",
      allAges: "全部库龄",
      bucket90Plus: "90 天以上",
      rowsPerPage: "每页行数",
      ageDays: "库龄",
      qtyOnHand: "现有数量",
      qtyReserved: "预留数量",
      qtyAvailable: "可用数量",
      receivedAt: "收货时间",
      updatedAt: "更新时间",
      agingRows: "老化库存行",
      stockValue: "库存价值",
      locationSku: "库位 SKU",
      oldestStock: "最老库存",
      agingRowsDescription: "按库位与批次分组的老化库存行。",
      qtyOnHandDescription: "当前范围内的现有库存数量。",
      stockValueDescription: "按当前商品成本估算的库存价值。",
      locationsAndBatches: "{locations} 个库位 • {batches} 个批次",
      availableQtyCaption: "{qty} 可用数量",
      aged90PlusCaption: "{count} 行 • {qty} 数量超过 90 天",
      daysValue: "{value} 天",
      agingDetails: "库龄明细",
      bucket0to30: "0-30 天",
      bucket31to60: "31-60 天",
      bucket61to90: "61-90 天",
      bucket91to180: "91-180 天",
      bucket181Plus: "181 天以上",
      totalQty: "总数量",
      totalValue: "总价值",
      avgAgeDays: "平均库龄",
      oldestAgeDays: "最老天数",
      warehouseLocation: "仓库 / 库位",
      batch: "批次",
      noRows: "所选筛选条件下未找到库龄数据。",
      pageOfTotal: "第 {page} / {totalPages} 页 • 共 {total} 行",
      previous: "上一页",
      next: "下一页",
      noValue: "--",
      unknown: "未知",
      reset: "重置",
      loadError: "加载库存库龄报表失败。请重试。",
      reportTooLarge:
        "此报表超过 5,000 条来源记录。请缩小商品或类别范围，或切换业务单位后重试。库龄筛选不会减少此限制所统计的记录数。",
      warehousesCaption: "覆盖 {count} 个仓库",
      rowsCaption: "{count} 个分组行",
      agingBasedOnReceiptDate: "库龄基于批次收货日期计算。",
      currentBusinessUnitScope: "范围限定为当前业务单元。",
      locationBatchGranularity: "每一行代表一个库位-批次库存余额。",
      groupBy: "分组方式",
      batchSubtotal: "批次小计",
      oldestAgeValue: "最久库龄：{value} 天",
      stockRowsCount: "{count} 条库存记录",
      ageDuration:
        "{years, plural, =0 {} other {# 年 }}{months, plural, =0 {} other {# 月 }}{days, plural, =0 {} other {# 天}}",
      ageZero: "0 天",
      itemSubtotal: "商品小计",
      oldestStockForItem: "该商品最老库存：{value} 天",
      batchesCount: "{count} 个批次",
    },
    shipmentsReportPage: {
      title: "到货运输报表",
      subtitle: "在当前业务单元范围内，按供应商、柜号和运输阶段跟踪采购入库运输。",
      exportPdf: "导出 PDF",
      exportingPdf: "正在导出 PDF...",
      generatedAt: "生成时间",
      filters: "筛选条件",
      search: "搜索",
      searchPlaceholder: "搜索装柜单、供应商单号、柜号、封条、批次或船名...",
      supplier: "供应商",
      shipmentStage: "状态",
      allSuppliers: "所有供应商",
      allStages: "全部阶段",
      incoming: "装柜中",
      inTransit: "运输中",
      arrived: "已到达",
      rowsPerPage: "每页行数",
      reset: "重置",
      totalShipments: "运输总数",
      totalShipmentsDescription: "当前范围内匹配的装柜单数量。",
      containers: "柜号数",
      containersDescription: "当前页中已记录柜号的运输数量。",
      totalQuantity: "总数量",
      totalQuantityDescription: "当前页运输数量总计。",
      totalValue: "总价值",
      totalValueDescription: "当前页运输金额总计。",
      shipments: "运输列表",
      loadList: "装柜单",
      containerSeal: "柜号 / 封条",
      eta: "预计到达",
      actualArrival: "实际到达",
      quantity: "数量",
      value: "价值",
      pageOfTotal: "第 {page} / {totalPages} 页 • 共 {total} 个运输",
      previous: "上一页",
      next: "下一页",
      noRows: "所选筛选条件下未找到运输数据。",
      noValue: "--",
      loadError: "加载运输报表失败。",
    },
    deliveryPerformanceReportPage: {
      title: "交付绩效",
      subtitle: "监控物流效率、交付及时性、运输时长和收货可靠性。",
      startDate: "开始日期",
      endDate: "结束日期",
      period: "发运期间",
      search: "搜索",
      searchPlaceholder: "搜索交付单、路线、仓库、司机或车牌...",
      direction: "方向",
      allDirections: "所有方向",
      outbound: "发出",
      inbound: "接收",
      internal: "内部",
      performanceStatus: "绩效",
      allStatuses: "所有绩效",
      onTime: "准时",
      late: "延迟",
      inTransit: "运输中",
      discrepancy: "差异",
      totalDeliveries: "交付总数",
      onTimeRate: "准时率",
      averageTransit: "平均运输时长",
      perfectDeliveryRate: "完美交付率",
      deliveryNote: "交付单",
      route: "路线",
      dispatched: "发运时间",
      required: "要求日期",
      received: "收货时间",
      performance: "绩效",
      transit: "运输时长",
      quantity: "数量",
      variance: "差异",
      dispatchedQuantity: "发出",
      receivedQuantity: "收到",
      hours: "小时",
      notAvailable: "--",
      deliveryCount: "显示 {shown} / {total} 个交付",
      noDeliveries: "所选筛选条件下未找到交付数据。",
      invalidDateRange: "请选择不超过 366 天的有效日期范围。",
      failedToGenerate: "生成交付绩效报表失败。",
    },
    productMovementReportsPage: {
      fastTitle: "畅销商品",
      fastSubtitle: "按所选期间内的销售数量、销售速度和收入排行商品。",
      slowTitle: "滞销商品",
      slowSubtitle: "按所选期间内的低流动或零流动情况排行有库存商品。",
      startDate: "开始日期",
      endDate: "结束日期",
      period: "期间",
      category: "分类",
      allCategories: "所有分类",
      rank: "排名",
      item: "商品",
      soldQty: "销售数量",
      revenue: "收入",
      velocity: "日均",
      stock: "库存",
      stockValue: "库存价值",
      stockValueAtRisk: "风险库存价值",
      daysCover: "覆盖",
      lastSold: "最近销售",
      totalProducts: "商品数",
      totalQtySold: "总销售",
      totalRevenue: "总收入",
      averageVelocity: "平均速度",
      pageOfTotal: "第 {page} / {totalPages} 页 • 共 {total} 个商品",
      noValue: "--",
    },
    salesAnalyticsPage: {
      title: "销售分析",
      subtitle: "按销售人员、地区和时间维度查看销售表现洞察",
      overviewTab: "概览",
      byTimeTab: "按时间",
      byEmployeeTab: "按员工",
      byLocationTab: "按地区",
    },
    analyticsFilters: {
      dateRange: "日期范围",
      salesAgent: "销售员",
      allAgents: "全部销售员",
      city: "城市",
      allCities: "全部城市",
      region: "区域",
      allRegions: "全部区域",
      resetFilters: "重置筛选",
    },
    analyticsDateRangePicker: {
      today: "今天",
      yesterday: "昨天",
      last7Days: "最近 7 天",
      last30Days: "最近 30 天",
      thisMonth: "本月",
      lastMonth: "上月",
      thisYear: "今年",
      pickDateRange: "选择日期范围",
      presets: "预设",
    },
    analyticsOverviewTab: {
      totalSales: "销售总额",
      transactions: "{count} 笔交易",
      totalCommissions: "佣金总额",
      earnedByAllAgents: "所有销售员获得的佣金",
      activeAgents: "活跃销售员",
      salesAgentsWithActivity: "有销售活动的销售员",
      averageOrderValue: "平均订单金额",
      perTransaction: "每笔交易",
      vsPreviousPeriod: "较上一期间",
      salesTrend: "销售趋势",
      dailySalesPerformance: "每日销售表现",
      noSalesData: "暂无销售数据",
      sales: "销售额",
      commission: "佣金",
      topSalesAgents: "前 5 名销售员",
      byTotalSales: "按销售总额",
      noEmployeeData: "暂无员工数据",
      topLocations: "前 5 名地区",
      byTotalSalesLocations: "按销售总额",
      noLocationData: "暂无地区数据",
    },
    analyticsByTimeTab: {
      salesTrendOverTime: "按时间的销售趋势",
      salesAndCommissionsByDate: "按日期统计的销售额和佣金",
      noSalesData: "暂无销售数据",
      sales: "销售额",
      commissions: "佣金",
      transactions: "交易数",
      salesOverTime: "时间维度销售",
      dailySalesBreakdown: "每日销售明细",
      date: "日期",
      averageOrderValue: "平均订单金额",
      showingEntries: "显示第 {from} 到 {to} 条，共 {total} 条",
      previous: "上一页",
      next: "下一页",
      pageOf: "第 {page} / {total} 页",
    },
    analyticsByEmployeeTab: {
      topEmployeesBySales: "按销售额排名前 10 的员工",
      salesCommissionComparison: "销售额与佣金对比",
      noEmployeeData: "暂无员工数据",
      sales: "销售额",
      commission: "佣金",
      commissionDistribution: "佣金分布",
      topEarnersByCommission: "按佣金排名前 5 的员工",
      noCommissionData: "暂无佣金数据",
      employeePerformanceLeaderboard: "员工表现排行榜",
      rankedByTotalSales: "按销售总额排序",
      rank: "排名",
      employee: "员工",
      code: "编码",
      territory: "负责区域",
      totalSales: "销售总额",
      transactions: "交易数",
      avgOrder: "平均订单",
      rate: "比例",
      noTerritory: "无负责区域",
      showingEntries: "显示第 {from} 到 {to} 条，共 {total} 条",
      previous: "上一页",
      next: "下一页",
      pageOf: "第 {page} / {total} 页",
    },
    analyticsByLocationTab: {
      topCitiesBySales: "按销售额排名前 10 的城市",
      salesPerformanceByCity: "按城市统计销售表现",
      noLocationData: "暂无地区数据",
      sales: "销售额",
      regionalDistribution: "区域分布",
      salesByRegion: "按区域统计销售",
      noRegionalData: "暂无区域数据",
      salesByLocation: "按地区销售",
      performanceBreakdown: "按城市和区域拆解表现",
      city: "城市",
      region: "区域",
      totalSales: "销售总额",
      transactions: "交易数",
      avgOrderValue: "平均订单金额",
      uniqueCustomers: "唯一客户数",
      topEmployee: "最佳员工",
      showingEntries: "显示第 {from} 到 {to} 条，共 {total} 条",
      previous: "上一页",
      next: "下一页",
      pageOf: "第 {page} / {total} 页",
    },
    commissionReportsPage: {
      title: "佣金报表",
      subtitle: "跟踪并分析员工佣金与收入",
      summaryTab: "汇总",
      detailsTab: "明细",
      byPeriodTab: "按期间",
    },
    customerLedgerReportsPage: {
      title: "客户台账报表",
      subtitle: "查看客户账户活动、付款、POS 销售和运行余额",
      filtersTitle: "报表筛选",
      filtersDescription: "选择客户并按期间或来源类型筛选台账。",
      customerPlaceholder: "选择客户",
      customerSearchPlaceholder: "搜索客户...",
      customerEmpty: "未找到客户",
      customerLoading: "正在加载客户...",
      customer: "客户",
      startDate: "开始日期",
      endDate: "结束日期",
      period: "期间",
      pageOfTotal: "第 {page} / {totalPages} 页 • 共 {total} 行",
      selected: "已选择",
      sourcePlaceholder: "来源",
      allSources: "所有来源",
      invoices: "发票",
      payments: "付款",
      pos: "POS",
      noCustomerSelected: "未选择客户",
      openingBalance: "期初余额",
      periodDebits: "本期借方",
      periodCredits: "本期贷方",
      closingBalance: "期末余额",
      chargesCaption: "发票和已结算 POS 销售",
      creditsCaption: "付款和 POS 结算",
      activeInvoicesCaption: "{count} 张未结发票",
      ledgerTitle: "台账分录",
      ledgerSearchPlaceholder: "搜索单据、方式或参考号...",
      selectCustomerTitle: "选择客户以生成台账",
      selectCustomerDescription: "报表只加载所选客户的台账分录，并使用服务端筛选。",
      loadErrorTitle: "无法加载客户台账",
      loadErrorDescription: "请刷新后重试。",
      emptyTitle: "未找到台账活动",
      emptyDescription: "请调整客户、日期、来源或搜索筛选。",
      date: "日期",
      source: "来源",
      document: "单据",
      description: "描述",
      debit: "借方",
      credit: "贷方",
      balance: "余额",
      referencePrefix: "参考",
      refreshing: "正在刷新台账...",
    },
    accountsReceivableAgingReportPage: {
      title: "应收账款账龄",
      subtitle: "按所选日期将未结客户发票余额分组到各账龄区间",
      asOfDate: "截至日期",
      customer: "客户",
      allCustomers: "所有客户",
      customerSearchPlaceholder: "搜索客户...",
      customerEmpty: "未找到客户",
      customerLoading: "正在加载客户...",
      clear: "清除",
      bucket: "账龄区间",
      allBuckets: "所有区间",
      current: "未到期",
      days1To30: "1-30",
      days31To60: "31-60",
      days61To90: "61-90",
      days90Plus: "90+",
      search: "搜索",
      searchPlaceholder: "搜索发票、客户代码或客户名称...",
      customers: "客户",
      invoices: "发票",
      totalBalance: "应收合计",
      invoiceDate: "发票日期",
      dueDate: "到期日期",
      daysOverdue: "天数",
      balance: "余额",
      pageOfTotal: "第 {page} / {totalPages} 页 • 共 {total} 张发票",
    },
    commissionSummary: {
      totalCommission: "佣金总额",
      fromTransactions: "来自 {count} 笔交易",
      totalSales: "销售总额",
      totalSalesVolume: "销售总量",
      paidCommission: "已支付佣金",
      fromPaidInvoices: "来自已付款发票",
      pendingCommission: "待支付佣金",
      fromUnpaidInvoices: "来自未付款发票",
      activeEmployees: "活跃员工",
      employeesWithCommissions: "有佣金记录的员工",
      effectiveRate: "有效佣金率",
      averageCommissionRate: "平均佣金比例",
      commissionInsights: "佣金洞察",
      keyPerformanceIndicators: "关键绩效指标",
      averageCommissionPerTransaction: "平均每笔交易佣金",
      commissionPayoutRate: "佣金支付率",
      averageSalesPerTransaction: "平均每笔交易销售额",
    },
    commissionDetails: {
      paid: "已支付",
      partiallyPaid: "部分支付",
      sent: "已发送",
      overdue: "逾期",
      title: "佣金明细",
      subtitle: "所有佣金记录的详细拆解",
      noRecords: "所选期间未找到佣金记录",
      invoice: "发票",
      date: "日期",
      employee: "员工",
      invoiceAmount: "发票金额",
      rate: "比例",
      splitPct: "分成 %",
      commission: "佣金",
      status: "状态",
    },
    commissionByPeriod: {
      title: "按期间统计佣金",
      subtitle: "趋势分析和期间比较（即将推出）",
      description: "期间分析功能即将推出",
    },
    pickingEfficiencyReportPage: {
      title: "拣货效率报表",
      subtitle: "衡量仓库拣货生产率以及基于短拣的准确率表现。",
      filters: "筛选条件",
      startDate: "开始日期",
      endDate: "结束日期",
      warehouse: "仓库",
      picker: "拣货员",
      primaryTable: "主表维度",
      allWarehouses: "所有仓库",
      allPickers: "所有拣货员",
      byPicker: "按拣货员",
      byWarehouse: "按仓库",
      loadError: "加载拣货效率报表失败。",
      pickLinesPerHour: "每小时拣货行数",
      linesInActiveHours: "{lines} 行，用时 {hours} 个有效小时",
      pickAccuracy: "拣货准确率",
      shortPickProxy: "基于短拣行的近似指标",
      avgPickTime: "平均拣货时间",
      completedPickLists: "已完成拣货单 {count} 个",
      shortPickRate: "短拣率",
      shortLines: "短拣行 {count} 行",
      quantityFillRate: "数量完成率",
      quantityFillRateDesc: "{picked} / {allocated} 数量",
      pickers: "拣货员",
      observedInPeriod: "所选期间内观察到",
      warehouses: "仓库",
      fulfillingWarehouses: "履约仓库",
      shortQty: "短缺数量",
      totalQuantityShortPicked: "短拣总数量",
      pickerPerformance: "拣货员表现",
      warehousePerformance: "仓库拣货表现",
      pickerLabel: "拣货员",
      warehouseLabel: "仓库",
      pickListsLabel: "拣货单",
      lines: "行数",
      linesPerHour: "行/小时",
      accuracy: "准确率",
      shortRate: "短拣率",
      avgTime: "平均时间",
      utilization: "利用率",
      noDataForFilters: "所选筛选条件下无数据。",
      pickLists: "{count} 个拣货单",
      unknown: "未知",
      shortPickReasons: "短拣原因",
      noShortReasons: "未记录短拣原因。",
      dailyTrend: "每日趋势",
      date: "日期",
      noDailyData: "所选期间内无每日数据。",
      topPickers: "最佳拣货员",
      noPickerData: "暂无拣货员数据。",
      hoursShort: "时",
      minutesShort: "分",
      linesPerHourShort: "行/小时",
    },
    transformationEfficiencyReportPage: {
      title: "转换效率",
      subtitle: "监控转换吞吐量、产出率、浪费、周期时间和成本差异。",
      filters: "筛选条件",
      startDate: "开始日期",
      endDate: "结束日期",
      warehouse: "仓库",
      template: "模板",
      status: "状态",
      primaryTable: "主表维度",
      allWarehouses: "所有仓库",
      allTemplates: "所有模板",
      completed: "已完成",
      preparing: "准备中",
      draft: "草稿",
      cancelled: "已取消",
      all: "全部",
      byTemplate: "按模板",
      byWarehouse: "按仓库",
      loadError: "加载转换效率报表失败。",
      orders: "订单数",
      completionRate: "完成率 {value}",
      yield: "产出率",
      outputQty: "产出 {value}",
      wasteRate: "浪费率",
      wasteQty: "浪费 {value}",
      avgCycleTime: "平均周期时间",
      executionToCompletion: "从执行到完成",
      planAdherence: "计划达成率",
      actualVsPlanned: "实际 {actual} / 计划 {planned}",
      costVariance: "成本差异",
      inputOutputCost: "投入 {input} / 产出 {output}",
      templates: "模板数",
      inSelectedPeriod: "所选期间内",
      warehouses: "仓库数",
      participatingWarehouses: "参与仓库",
      templatePerformance: "模板表现",
      warehousePerformance: "仓库表现",
      templateLabel: "模板",
      warehouseLabel: "仓库",
      waste: "浪费",
      plan: "计划",
      avgCycle: "平均周期",
      variance: "差异",
      noDataForFilters: "所选筛选条件下无数据。",
      completedSuffix: "完成率 {value}",
      unknown: "未知",
      wasteReasons: "浪费原因",
      noWasteReasons: "未记录浪费原因。",
      dailyTrend: "每日趋势",
      date: "日期",
      completion: "完成率",
      noDailyData: "所选期间内无每日数据。",
      hoursShort: "时",
      minutesShort: "分",
    },
    itemLocationBatchReportPage: {
      subtotal: "小计",
      groupBy: "分组方式",
      includeEmptyBatches: "包含空批次",
      tooLarge: "报表超过 10,000 行。请缩小仓库、库位或商品筛选范围后重试。",
      incomplete: "报表数据已更改或未能完整加载。请重新预览。",
      cancelPreview: "取消预览",
      previewTimeout: "PDF 生成时间过长。请缩小仓库、库位或商品筛选范围后重试。",
      title: "商品库位（库位 + 批次）报表",
      subtitle: "按精确仓库库位和批次查看库存余额，包括库位批次 SKU。",
      warehouse: "仓库",
      item: "商品",
      location: "库位",
      locations: "库位",
      itemsSelected: "已选择 {count} 个商品",
      clearItems: "清除所选商品",
      itemSelectionLimit: "最多可选择 {count} 个商品。",
      retryItemOptions: "重试",
      allLocations: "所有库位",
      locationsSelected: "已选择 {count} 个库位",
      clearLocations: "清除所选库位",
      locationSelectionLimit: "最多可选择 {count} 个库位。",
      locationOptionsLoadError: "无法加载库位。",
      retryLocationOptions: "重试",
      loadError: "加载商品库位批次报表失败。",
      reserved: "预留",
      available: "可用",
      noRows: "所选筛选条件下未找到记录。",
      warehouseLocation: "仓库 / 库位",
      batch: "批次",
      locationSku: "库位 SKU",
      onHand: "现有",
      noValue: "--",
    },
    loadListsPage: {
      title: "装载单",
      subtitle: "管理供应商发运和交付",
      createAction: "创建装载单",
      searchPlaceholder: "按装载单号、集装箱号、封条号、批次搜索...",
      statusFilterLabel: "按状态筛选",
      statusHeading: "状态",
      openStatusGroup: "进行中",
      closedStatusGroup: "已结束",
      summaryLabel: "装载单汇总",
      loadListCount: "{count} 张装载单",
      openLoadListCount: "{count} 张进行中",
      lateLoadListCount: "{count} 张超过预计到达",
      listLabel: "装载单",
      searchLabel: "搜索装载单",
      noMatchingTitle: "没有符合筛选条件的装载单",
      noMatchingDescription: "请选择其他状态，或修改搜索和筛选条件。",
      allSuppliers: "所有供应商",
      draft: "草稿",
      confirmed: "已确认",
      inTransit: "在途",
      arrived: "已到达",
      receiving: "收货中",
      pendingApproval: "待审批",
      received: "已收货",
      cancelled: "已取消",
      llNumber: "装载单号",
      supplier: "供应商",
      clearDestinationBusinessUnit: "清除目标业务单元",
      containerSeal: "集装箱 / 封条",
      totalAmount: "总金额",
      actions: "操作",
      supplierPrefix: "供应商：{value}",
      loadError: "加载装载单失败。请重试。",
      emptyTitle: "未找到装载单",
      emptyDescription: "创建第一张装载单以开始使用。",
      noValue: "-",
      view: "查看",
      edit: "编辑",
      confirm: "确认",
      confirmTitle: "确认装载单",
      confirmDescription: "确定要确认 {code} 吗？确认后将无法修改商品。",
      confirming: "确认中...",
      confirmSuccess: "装载单确认成功",
      confirmError: "确认装载单失败",
      delete: "删除",
      deleteTitle: "删除装载单",
      deleteDescription: "确定要删除 {code} 吗？此操作无法撤销，系统将永久移除此装载单。",
      cancel: "取消",
      cancelTitle: "取消装载单",
      cancelDescription: "确定要取消 {code} 吗？此操作无法撤销。",
      cancelBack: "不，返回",
      cancelling: "取消中...",
      confirmCancel: "是，取消",
      cancelSuccess: "装载单取消成功",
      cancelError: "取消装载单失败",
      deleting: "删除中...",
      deleteSuccess: "装载单删除成功",
      displayModeLabel: "显示方式",
      scheduleView: "日程",
      tableView: "表格",
      allStatuses: "所有状态",
      searchSupplier: "搜索供应商...",
      noSuppliersFound: "未找到供应商",
      loadingSuppliers: "正在加载供应商...",
      clearSupplier: "清除供应商",
      retry: "重试",
      arrival: "到达",
      pastEtaGroup: "超过预计到达",
      pastEtaGroupHint: "在途且预计到达早于 {date}",
      unscheduledGroup: "未排期",
      unscheduledGroupHint: "尚未设置预计到达日期的进行中装载单",
      upcomingGroup: "即将到达",
      upcomingGroupHint: "预计 {date} 或之后到达",
      arrivedGroup: "已到达",
      arrivedGroupHint: "最近到达的排在前面",
      showMore: "显示更多",
      groupShownCount: "显示 {shown} / {total}",
      noEta: "无预计到达",
      etaDate: "预计 {date}",
      expected: "预计到达",
      arrivedOnEta: "按期到达",
      arrivedEarly: "提前 {count} 天",
      arrivedLate: "延迟 {count} 天",
      noEtaRecorded: "未记录预计到达",
      pastEtaDays: "超过预计到达 {count} 天",
      createdOn: "创建于 {date}",
      batchValue: "批次 {value}",
      supplierDestination: "{code} · 发往 {destination}",
      noContainer: "无集装箱",
      moreActionsFor: "{code} 的更多操作",
      deleteError: "删除装载单失败",
    },
    loadListPage: {
      createTitle: "新建装载单",
      createDescription: "记录供应商已装载的货物，以便目标业务单元收货。保存后将分配装载单号。",
      editTitle: "编辑 {code}",
      editDescription: "保存后更改生效。",
      viewDescription: "{supplier} 发往 {destination}",
      loading: "正在加载装载单...",
      loadError: "加载装载单失败。",
      notFound: "未找到装载单。",
      notEditable: "此装载单无法编辑。只能修改本业务单元的草稿或已确认装载单。",
      viewLoadList: "查看装载单",
      backToLoadLists: "返回装载单列表",
      statusDraft: "草稿",
      statusConfirmed: "已确认",
      statusInTransit: "在途",
      statusArrived: "已到达",
      statusReceiving: "收货中",
      statusPendingApproval: "待审批",
      statusReceived: "已收货",
      statusCancelled: "已取消",
      shipmentTitle: "发运信息",
      shipmentDescription: "发货方、目的地以及供应商自己的单号。",
      containerTitle: "集装箱",
      containerDescription: "选填。请按运输单据填写。",
      transitTitle: "运输",
      notesTitle: "备注",
      notesDescription: "团队需要了解的关于此批货物的信息。",
      itemsTitle: "商品",
      supplier: "供应商",
      selectSupplier: "选择供应商",
      searchSupplier: "搜索供应商",
      noSupplierFound: "未找到供应商。",
      loadingSuppliers: "正在加载供应商...",
      destinationBusinessUnit: "目标仓库",
      destinationLockedHint: "创建装载单时已设定",
      sourceBusinessUnit: "来源业务单元",
      supplierLlNumber: "供应商装载单号",
      supplierLlNumberPlaceholder: "按供应商装载单上的编号填写",
      loadDate: "装载日期",
      containerNumber: "集装箱号",
      sealNumber: "封条号",
      batchNumber: "批次号",
      batchNumberPlaceholder: "供应商批次或批号",
      linerName: "船公司",
      linerNamePlaceholder: "航运公司",
      estimatedArrival: "预计到达",
      actualArrival: "实际到达",
      notArrivedYet: "尚未到达",
      notProvided: "未提供",
      notesPlaceholder: "搬运说明、部分发货、缺失单据等...",
      total: "合计",
      noItemsTitle: "尚无商品",
      noItemsDescription: "请通过上方的新增商品行至少添加一个商品。",
      noItemsViewDescription: "此装载单没有商品。",
      itemLinked: "已关联",
      mixedCurrencyNotAllowed: "装载单不能混用币种。请按币种分别创建装载单。",
      lineItemsRequired: "保存前请至少添加一个商品。",
      summaryTitle: "摘要",
      summaryStatus: "状态",
      summarySupplier: "供应商",
      summaryDeliverTo: "送达",
      summaryLoaded: "装载",
      summaryArrives: "到达",
      summaryContainer: "集装箱",
      summaryItems: "商品",
      unsavedChanges: "有未保存的更改",
      createAction: "创建装载单",
      saveChanges: "保存更改",
      saving: "保存中...",
      cancel: "取消",
      discardChanges: "放弃更改",
      createNote: "保存为草稿。",
      pendingEntryNote: "新增商品中的商品尚未添加，不会被保存。",
      createdBy: "由 {name} 创建 · {date}",
      receivedBy: "由 {name} 收货 · {date}",
      approvedBy: "由 {name} 审批 · {date}",
      createSuccess: "装载单已创建",
      updateSuccess: "装载单已更新",
      saveError: "保存装载单失败",
      noValue: "--",
      edit: "编辑",
      confirm: "确认",
      linkStockRequisitions: "关联库存请购",
      markInTransit: "标记为在途",
      markInTransitHint: "需要填写船公司和预计到达日期。",
      markArrived: "标记为已到达",
      markArrivedHint: "货物到达 {destination} 后再标记为已到达。",
      reverseToInTransit: "退回在途",
      confirmTitle: "确认装载单",
      confirmDescription: "确认此装载单？确认后即可标记为在途。",
      confirming: "确认中...",
      inTransitTitle: "标记为在途",
      inTransitDescription: "这会将供应商发运标记为正在运往目标业务单元。",
      saveAndMarkInTransit: "保存并标记为在途",
      editTransitDetails: "编辑运输信息",
      editTransitDetailsDescription: "清空字段即可删除其已保存的值。",
      transitDetailsSaved: "运输信息已更新",
      transitDetailsInvalid: "请检查船公司名称和预计到达日期，然后重试。",
      transitDetailsScopeRequired: "请先选择来源业务单元，再编辑运输信息。",
      transitDetailsForbidden: "您需要具有此业务单元的运输管理权限。",
      transitDetailsUnavailable:
        "当前无法编辑此装载单的运输信息。请刷新页面并检查单据状态和来源业务单元。",
      transitDetailsSaveError: "运输信息保存失败。请重试。",
      updating: "更新中...",
      arrivedTitle: "标记为已到达",
      arrivedDescription:
        "这会将装载单标记为已到达目标业务单元并创建草稿收货单。开始收货时再选择实际收货仓库。",
      reverseArrivalTitle: "撤销到达",
      reverseArrivalDescription: "这会将装载单退回在途，并删除到达时自动创建且未处理的草稿收货单。",
      confirmReverseArrival: "退回在途",
      cancelBack: "不，返回",
      statusUpdateSuccess: "装载单已标记为 {status}",
      statusUpdateError: "更新装载单状态失败",
    },
    linkStockRequisitionsDialog: {
      title: "关联库存请购",
      description: "{supplier} · 选择一个装载单商品，然后勾选它要履行的请购行。",
      loadListItems: "装载单商品",
      itemCount: "{count} 个商品",
      noItems: "此装载单没有可关联的商品。",
      itemLinkedStatus: "已关联 {linked} / {total}",
      itemPendingStatus: "已关联 {linked} / {total} · {count} 个待提交",
      fullyLinked: "已全部关联",
      checkQuantities: "请检查数量",
      leftToLink: "/ {total} {unit} 待关联",
      packMatchNote: "显示此商品 {pack} 的请购行。其他包装规格的请购行显示在对应的装载单商品下。",
      packOptionMissing: "缺少包装规格",
      packOptionMissingDescription: "此装载单商品没有包装规格，无法与请购行匹配。",
      packUnitLabel: "{unit} · 每包含 {qty} 个基本单位",
      searchPlaceholder: "按请购单号搜索",
      loading: "正在加载请购行",
      eligibleLoadError: "无法加载请购行。请重新打开对话框后重试。",
      noRequisitionsForPack: "没有与此商品和包装规格匹配的待处理请购行。",
      noSearchResults: "没有符合搜索条件的请购行。",
      noRequisitionsSupplier: "仅列出 {supplier} 的请购。",
      previous: "上一页",
      next: "下一页",
      pageOfTotal: "第 {page} 页，共 {totalPages} 页 · {total} 行",
      selectColumn: "选择",
      selectLine: "关联 {reference}",
      requisition: "请购单",
      requestedOn: "申请日期 {date}",
      requested: "申请数量",
      outstanding: "待处理",
      linkQty: "关联数量",
      linkQtyFor: "{reference} 的关联数量",
      nothingLeftToLink: "没有可关联的数量",
      alreadyLinkedLabel: "已关联",
      quantityRequired: "请输入大于 0 的数量。",
      exceedOutstanding:
        "{reference} 中 {pack} 的待处理数量为 {limit}。请输入不超过 {limit} 的数量。",
      exceedAvailableLoadListQty:
        "装载单中 {pack} 的剩余数量为 {limit}。请输入不超过 {limit} 的数量。",
      currentLinks: "当前关联",
      linkedStatus: "已关联",
      linkActions: "{reference} 的操作",
      unknownItem: "未知商品",
      unknownReference: "未知参考",
      removeLink: "移除关联",
      removeLinkSuccess: "关联已移除。",
      removeLinkError: "无法移除关联，请重试。",
      loadListNotModifiable:
        "请在来源业务单位中，为草稿、已确认或运输中的装载单添加关联。请刷新以查看当前状态。",
      linksReady: "{count} 个关联待创建，涉及 {itemCount} 个商品",
      nothingSavedYet: "创建关联前不会保存任何内容。",
      fixQuantities: "创建关联前请修正 {count} 个数量。",
      noPendingLinks: "勾选请购行以进行关联。",
      linkSuccess: "已创建 {count} 个关联。",
      linkError: "无法关联请购，请重试。",
      staleLoadListItems: "提交关联前装载单已发生变化。请检查刷新后的商品并重试。",
      packMismatch: "包装规格必须一致。请取消勾选规格不符的请购行，并选择包装规格相同的请购行。",
      submit: "创建关联",
      submitCount: "创建 {count} 个关联",
      submitting: "创建中...",
      cancel: "取消",
    },
    loadListValidation: {
      supplierRequired: "供应商为必填项",
      destinationBusinessUnitRequired: "目标仓库为必填项",
      dateInvalid: "请输入完整有效的日期，或清空该日期的所有部分。",
    },
    grnsPage: {
      title: "收货单",
      subtitle: "管理仓库收货和入库",
      searchPlaceholder: "按收货单号、集装箱号、封条号搜索...",
      statusPlaceholder: "状态",
      warehousePlaceholder: "仓库",
      allStatus: "所有状态",
      allWarehouses: "所有仓库",
      draft: "草稿",
      receiving: "收货中",
      paused: "已暂停",
      pendingApproval: "待确认",
      approved: "已确认",
      rejected: "已拒绝",
      cancelled: "已取消",
      grnNumber: "收货单号",
      loadList: "装载单",
      supplier: "供应商",
      warehouse: "仓库",
      containerSeal: "集装箱 / 封条",
      receivingDate: "收货日期",
      status: "状态",
      receivedBy: "收货人",
      actions: "操作",
      supplierPrefix: "供应商：{value}",
      notStarted: "未开始",
      loadError: "加载收货单失败。请重试。",
      emptyTitle: "未找到收货单",
      emptyDescription: "装载单到达后会自动创建收货单。",
      noValue: "-",
      view: "查看",
      submit: "提交",
      submitForApproval: "提交确认",
      submitTitle: "提交收货单确认",
      submitDescription: "提交 {grnNumber} 确认？",
      submitting: "提交中...",
      submitSuccess: "收货单已提交确认",
      submitError: "提交收货单失败",
      submitMissingReceivedQty: "提交前请为所有收货单商品输入收货数量。",
      confirm: "确认收货",
      confirmTitle: "确认收货单",
      confirmDescription:
        "确定要确认 {grnNumber} 吗？这将确认已暂存到上架区的收货库存。此操作无法撤销。",
      confirming: "确认中...",
      confirmSuccess: "收货单确认成功",
      confirmError: "确认收货单失败",
      delete: "删除",
      deleteTitle: "删除收货单",
      deleteDescription: "确定要删除 {code} 吗？此操作无法撤销，系统将永久移除此收货单。",
      cancel: "取消",
      deleting: "删除中...",
      deleteSuccess: "收货单删除成功",
      deleteError: "删除收货单失败",
    },
    grnDetailPage: {
      draft: "草稿",
      receiving: "收货中",
      paused: "已暂停",
      pendingApproval: "待确认",
      approved: "已确认",
      rejected: "已拒绝",
      cancelled: "已取消",
      loadError: "加载收货单失败。请重试。",
      goBack: "返回",
      loadListLabel: "装载单：{value}",
      startReceiving: "开始收货",
      startingReceiving: "正在开始...",
      startReceivingSuccess: "收货单收货已开始",
      startReceivingError: "开始收货单收货失败",
      grnNotGenerated: "收货单尚不可用",
      grnNotGeneratedDescription: "请先将装载单标记为已到达，以生成收货单后再开始收货。",
      saving: "保存中...",
      saveChanges: "保存更改",
      submitting: "提交中...",
      submitForApproval: "提交确认",
      confirm: "确认收货",
      grnInformation: "收货单信息",
      grnNumber: "收货单号",
      loadList: "装载单",
      container: "集装箱",
      seal: "封条",
      batchNumber: "批次号",
      locationDates: "业务单元与日期",
      warehouse: "仓库",
      businessUnit: "业务单元",
      deliveryDate: "到货日期",
      receivingDate: "收货日期",
      notStarted: "未开始",
      supplierPersonnel: "供应商与人员",
      supplier: "供应商",
      createdBy: "创建人",
      receivedBy: "收货人",
      checkedBy: "复核人",
      receiveItemsTab: "收货项目",
      damageItemsTab: "损坏项目",
      notesTab: "备注",
      receivedItems: "已收货项目",
      receiveItemsEditableDescription: "录入收货数量和损坏信息",
      receiveItemsReadonlyDescription: "查看收货项目详情",
      itemsCount: "{count} 个项目",
      itemName: "物料名称",
      unitWithQtyPerUnitLabel: "单位",
      qtyPerUnitInlineLabel: "每单位数量：{qty}",
      requestedQtyLabel: "请求数量",
      totalQtyLabel: "总数量",
      expected: "应收",
      received: "实收",
      damaged: "损坏",
      boxes: "箱数",
      variance: "差异",
      notes: "备注",
      addNotesPlaceholder: "添加备注...",
      additionalNotes: "附加备注",
      noNotes: "暂无备注。",
      additionalNotesPlaceholder: "添加此收货单的备注...",
      confirmTitle: "确认收货单",
      confirmDescription:
        "确定要确认 {grnNumber} 吗？这将确认已暂存到上架区的收货库存。此操作无法撤销。",
      confirmationNotes: "确认备注（可选）",
      confirmationNotesPlaceholder: "添加确认备注...",
      confirming: "确认中...",
      updateSuccess: "收货单更新成功",
      updateError: "更新收货单失败",
      submitSuccess: "收货单已提交确认",
      submitError: "提交收货单失败",
      confirmSuccess: "收货单确认成功",
      confirmError: "确认收货单失败",
      noValue: "-",
    },
    tabletPicking: {
      linesCount: "{count} 行",
      createdBy: "创建人：{name}",
      createdOn: "创建于：{date}",
      unknownUser: "未知",
    },
    grnDamagedItemsSection: {
      title: "损坏项目",
      description: "报告并跟踪损坏或有缺陷的项目",
      reportDamage: "报告损坏",
      empty: "暂无已报告的损坏项目",
      item: "项目",
      quantity: "数量",
      damageType: "损坏类型",
      descriptionLabel: "描述",
      reportedBy: "报告人",
      reportedDate: "报告日期",
      status: "状态",
      actionTaken: "处理措施",
      actions: "操作",
      broken: "破损",
      defective: "瑕疵",
      missing: "缺失",
      expired: "过期",
      wrongItem: "错货",
      other: "其他",
      reported: "已报告",
      processing: "处理中",
      resolved: "已解决",
      validationError: "请选择项目并输入有效数量",
      createSuccess: "损坏项目报告成功",
      createError: "报告损坏项目失败",
      updateSuccess: "损坏项目更新成功",
      updateError: "更新损坏项目失败",
      deleteSuccess: "损坏项目删除成功",
      deleteError: "删除损坏项目失败",
      createTitle: "报告损坏项目",
      createDescription: "记录此收货单中的损坏或有缺陷项目",
      itemLabel: "项目 *",
      selectItem: "选择项目",
      quantityLabel: "数量 *",
      damageTypeLabel: "损坏类型 *",
      descriptionPlaceholder: "描述损坏情况...",
      cancel: "取消",
      reporting: "提交中...",
      report: "提交",
      updateTitle: "更新损坏项目",
      updateDescription: "更新处理措施和状态",
      statusLabel: "状态",
      actionTakenLabel: "处理措施",
      actionTakenPlaceholder: "描述已采取的措施...",
      updating: "更新中...",
      update: "更新",
      deleteTitle: "删除损坏项目",
      deleteDescription: "确定要删除此损坏项目记录吗？此操作无法撤销。",
      deleting: "删除中...",
      delete: "删除",
      noValue: "-",
    },
    stockRequestsPage: {
      title: "库存调拨",
      subtitle: "管理库存调拨及履行流程",
      deliveryNotes: "送货单",
      createRequest: "创建申请",
      searchPlaceholder: "搜索库存调拨...",
      statusPlaceholder: "状态",
      priorityPlaceholder: "优先级",
      allStatus: "所有状态",
      allPriority: "所有优先级",
      draft: "草稿",
      submitted: "已提交",
      approved: "已批准",
      picking: "拣货中",
      picked: "已拣货",
      dispatched: "已发运",
      received: "已接收",
      allocating: "分配中",
      partiallyAllocated: "部分分配",
      allocated: "已分配",
      partiallyFulfilled: "部分完成",
      fulfilled: "已完成",
      completed: "已完成",
      cancelled: "已取消",
      low: "低",
      normal: "普通",
      high: "高",
      urgent: "紧急",
      requestNumber: "申请单号",
      requestDate: "申请日期",
      requiredDate: "需求日期",
      requestedByWarehouse: "申请方仓库",
      requestedToWarehouse: "供货方仓库",
      requestedByBusinessUnit: "申请业务单元",
      requestedToBusinessUnit: "履行业务单元",
      priority: "优先级",
      status: "状态",
      receivedDate: "接收日期",
      requestedByUser: "申请人",
      actions: "操作",
      loadingError: "加载库存调拨失败。请重试。",
      emptyTitle: "未找到库存调拨",
      emptyDescription: "创建第一张申请单以开始使用。",
      edit: "编辑",
      delete: "删除",
      submit: "提交",
      approve: "批准",
      reject: "拒绝",
      dispatch: "发运",
      receive: "接收",
      cancel: "取消",
      noActions: "--",
      noWarehouse: "--",
      noBusinessUnit: "--",
      deleteTitle: "删除库存调拨",
      deleteDescription: "确定要删除申请单 {code} 吗？此操作无法撤销。",
      deleting: "删除中...",
      actionRequestLabel: "申请单",
      reasonPlaceholder: "输入原因...",
      processing: "处理中...",
      submitTitle: "提交库存调拨",
      submitDescription: "确定要提交此库存调拨以供审批吗？",
      approveTitle: "批准库存调拨",
      approveDescription: "确定要批准此库存调拨吗？",
      rejectTitle: "拒绝库存调拨",
      rejectDescription: "确定要拒绝此库存调拨吗？请提供原因。",
      dispatchTitle: "发运库存调拨",
      dispatchDescription: "发运已拣货数量并过账出库库存移动吗？",
      completeTitle: "完成库存调拨",
      completeDescription: "确定要完成此库存调拨吗？这将创建库存交易并更新库存数量。",
      cancelTitle: "取消库存调拨",
      cancelDescription: "确定要取消此库存调拨吗？请提供原因。",
      warehousesMustDiffer: "申请方仓库和供货方仓库必须不同。",
      warehouseUnavailable: "所选仓库已不可用，请选择其他仓库。",
      warehouseImmutable: "库存调拨创建后不能更改仓库。",
    },
    stockRequestPage: {
      createTitle: "新建库存调拨",
      createDescription: "向其他仓库申请库存。保存时会分配申请单号。",
      editTitle: "编辑 {code}",
      editDescription: "保存后更改生效。",
      viewDescription: "{from} 至 {to}",
      loading: "正在加载库存调拨...",
      loadError: "加载库存调拨失败。",
      notFound: "未找到库存调拨。",
      notEditable: "此库存调拨无法编辑。只有本仓库的草稿可以修改，且仅限拥有编辑权限的用户。",
      viewStockRequest: "查看库存调拨",
      backToStockRequests: "返回库存调拨",
      statusDraft: "草稿",
      statusSubmitted: "已提交",
      statusApproved: "已批准",
      statusAllocating: "分配中",
      statusPartiallyAllocated: "部分分配",
      statusAllocated: "已分配",
      statusPicking: "拣货中",
      statusPicked: "已拣货",
      statusDispatched: "已发运",
      statusDelivered: "已送达",
      statusReceived: "已接收",
      statusPartiallyFulfilled: "部分完成",
      statusFulfilled: "已完成",
      statusCompleted: "已完成",
      statusCancelled: "已取消",
      priorityLow: "低",
      priorityNormal: "普通",
      priorityHigh: "高",
      priorityUrgent: "紧急",
      transferTitle: "调拨信息",
      transferDescription: "由哪个仓库供货、何时需要以及紧急程度。",
      requestedBy: "申请方",
      requestedByHint: "您当前的仓库",
      requestedTo: "供货方",
      requestedToLockedHint: "在创建调拨时设定",
      requestedToBatchHint: "移除已指定的批次后才能更改仓库",
      requestDate: "申请日期",
      requiredDate: "需求日期",
      priority: "优先级",
      requestedByUser: "申请人",
      receivedDate: "接收日期",
      receivedBy: "接收人",
      itemsTitle: "商品",
      noItemsTitle: "尚无商品",
      noItemsDescription: "请通过上方的新增商品行至少添加一个商品。",
      noItemsViewDescription: "此库存调拨没有商品。",
      notesTitle: "用途与备注",
      notesDescription: "需要此批库存的原因，以及供货仓库需要了解的事项。",
      purpose: "用途",
      purposePlaceholder: "补货、门店开业、客户订单...",
      notes: "备注",
      notesPlaceholder: "搬运说明、送货时间段...",
      notProvided: "未提供",
      deliveryNotesTitle: "送货单",
      noDeliveryNotes: "尚未关联送货单。",
      autoBatch: "自动（先进先出）",
      autoBatchHint: "优先拣选最早入库的库存",
      batchAvailable: "可用 {qty}",
      selectRequestedToFirst: "请先选择供货方",
      searchBatch: "搜索批次...",
      noBatchesAvailable: "没有可用批次",
      loadingBatches: "正在加载批次...",
      batchInsufficient: "此批次可用 {available} 个基本单位，但需要 {required} 个。",
      lineItemsRequired: "保存前请至少添加一个商品。",
      summaryTitle: "摘要",
      summaryStatus: "状态",
      summaryFrom: "发出方",
      summaryTo: "接收方",
      summaryRequiredBy: "需求日期",
      summaryPriority: "优先级",
      summaryItems: "商品",
      unsavedChanges: "有未保存的更改",
      createAction: "创建库存调拨",
      saveChanges: "保存更改",
      saving: "保存中...",
      cancel: "取消",
      discardChanges: "放弃更改",
      createNote: "保存为草稿。准备好后再提交审批。",
      pendingEntryNote: "新增商品中的商品尚未添加，不会被保存。",
      createdBy: "由 {name} 申请 · {date}",
      createSuccess: "库存调拨已创建",
      updateSuccess: "库存调拨已更新",
      saveFailed: "无法保存库存调拨，请重试。",
      authenticationRequired: "请重新登录后再保存此库存调拨。",
      saveForbidden: "您无权在此业务单元中保存库存调拨。",
      contextRequired: "请选择有效的业务单元后再保存此库存调拨。",
      notDraft: "此库存调拨已不再是草稿，请刷新页面后重试。",
      invalidDetails: "请完整填写必填的库存调拨信息后再保存。",
      businessUnitsMustDiffer: "申请方仓库和供货方仓库必须不同。",
      businessUnitUnavailable: "所选供货仓库已不可用，请选择其他仓库。",
      businessUnitImmutable: "库存调拨创建后不能更改供货仓库。",
      invalidItems: "请添加 1 至 200 个库存调拨商品。",
      invalidLine: "一个或多个库存调拨明细包含无效值。",
      itemUnavailable: "某个商品已不可用，请刷新商品列表后重试。",
      unitUnavailable: "所选单位已不可用，请重新选择单位后重试。",
      unitMismatch: "所选单位与商品不匹配，请重新选择单位后重试。",
      batchUnavailable: "所选批次在供货仓库中已不可用。",
      batchQuantityUnavailable: "所选批次的可用数量已不足。",
      noValue: "--",
      edit: "编辑",
      submit: "提交",
      approve: "批准",
      reject: "拒绝",
      cancelTransfer: "取消调拨",
      delete: "删除",
      submitHint: "提交后，供货仓库即可审批，且无法再编辑。",
      submitTitle: "提交库存调拨",
      submitDescription: "确定要提交此库存调拨以供审批吗？",
      approveTitle: "批准库存调拨",
      approveDescription: "确定要批准此库存调拨吗？",
      rejectTitle: "拒绝库存调拨",
      rejectDescription: "确定要拒绝此库存调拨吗？请提供原因。",
      cancelTitle: "取消库存调拨",
      cancelDescription: "确定要取消此库存调拨吗？请提供原因。",
      deleteTitle: "删除库存调拨",
      deleteDescription: "确定要删除申请单 {code} 吗？此操作无法撤销。",
      reason: "原因",
      reasonPlaceholder: "输入原因...",
      goBack: "不，返回",
      processing: "处理中...",
    },
    stockRequestValidation: {
      requestDateRequired: "申请日期为必填项",
      requiredDateRequired: "需求日期为必填项",
      requestedByRequired: "申请方为必填项",
      requestedToRequired: "供货方为必填项",
      requestingAndFulfillingMustDiffer: "供货方必须不同于申请方",
    },
    receiveStockRequestDialog: {
      title: "接收库存调拨",
      description: "接收申请单 {code} 的商品",
      from: "来源",
      to: "目标",
      requiredDate: "需求日期",
      status: "状态",
      receivedDateLabel: "接收日期",
      itemsToReceive: "待接收商品",
      item: "商品",
      requested: "申请数量",
      dispatched: "已发运",
      received: "已接收",
      receiveNow: "本次接收 *",
      location: "库位",
      selectLocation: "选择库位",
      selectWarehouseFirst: "请先选择仓库",
      notesLabel: "备注",
      notesPlaceholder: "关于本次收货的备注...",
      cancel: "取消",
      receiving: "接收中...",
      receiveAction: "接收",
      noWarehouse: "--",
      receiveQtyRequired: "请至少为一个商品输入接收数量",
      receiveSuccess: "库存调拨接收成功。",
      receiveError: "接收库存调拨失败",
    },
    receiveStockRequestValidation: {
      receivedDateRequired: "接收日期为必填项",
      receivedQtyMin: "数量不能为负数",
    },
  },
};
