// =============================================================================
// TypeScript types matching StockX Zod schemas from the main app
// =============================================================================

// --- Listing ---

export type StockXListingStatus = "INACTIVE" | "ACTIVE" | "DELETED" | "CANCELED" | "MATCHED" | "COMPLETED";

export type StockXOperationStatus = "PENDING" | "SUCCEEDED" | "FAILED";

export type StockXOperationType = "CREATE" | "UPDATE" | "DELETE" | "ACTIVATE" | "DEACTIVATE" | "CANCEL_ORDER" | "RECLAIM" | "CANCEL_RECLAIM";

export type StockXCurrencyCode = "USD" | "EUR" | "GBP" | "CAD" | "AUD" | "JPY";

export type StockXInventoryType = "STANDARD" | "FLEX" | "DFS" | "DIRECT";

export interface StockXListingProduct {
  productId?: string;
  productName?: string;
  styleId?: string;
  productType?: string;
}

export interface StockXListingVariant {
  variantId?: string;
  variantName?: string;
}

export interface StockXListingBatch {
  batchId?: string;
  itemId?: string;
}

export interface StockXListingAsk {
  askId?: string;
  amount?: string;
}

export interface StockXListingOrder {
  orderNumber?: string;
}

export interface StockXAuthenticationDetails {
  status?: string | null;
  failureNotes?: string | null;
}

export interface StockXListing {
  listingId: string;
  status?: StockXListingStatus;
  amount?: string | null;
  currencyCode?: string;
  inventoryType?: string;
  createdAt?: string;
  updatedAt?: string;
  batch?: StockXListingBatch | null;
  ask?: StockXListingAsk | null;
  order?: StockXListingOrder | null;
  product?: StockXListingProduct | null;
  variant?: StockXListingVariant | null;
  authenticationDetails?: StockXAuthenticationDetails | null;
}

// --- Operation ---

export interface StockXOperation {
  id: string;
  listingId?: string;
  type?: StockXOperationType;
  status: StockXOperationStatus;
  errors?: Array<{ code: string; message: string }>;
  createdAt?: string;
  updatedAt?: string;
}

// --- Operation Response (from create/delete) ---

export interface StockXOperationResponse {
  operationId: string;
  operationStatus: StockXOperationStatus;
  operationType?: StockXOperationType;
  listingId?: string;
}

// --- Order ---

export type StockXOrderStatus =
  | "CREATED" | "CCAUTHORIZATIONFAILED" | "SHIPPED" | "RECEIVED"
  | "AUTHENTICATING" | "AUTHENTICATED" | "PAYOUTPENDING" | "PAYOUTCOMPLETED"
  | "SYSTEMFULFILLED" | "PAYOUTFAILED" | "SUSPENDED" | "PENDING"
  | "AUTHFAILED" | "DIDNOTSHIP" | "CANCELED" | "COMPLETED" | "RETURNED" | "UNKNOWN";

export interface StockXPayout {
  totalPayout?: string;
  salePrice?: string;
  totalAdjustments?: string;
  currencyCode?: string;
  adjustments?: Array<{
    type?: string;
    amount?: string;
    percentage?: string;
  }>;
}

export interface StockXOrder {
  orderNumber: string;
  listingId?: string | null;
  askId?: string;
  amount?: string;
  currencyCode?: string;
  status?: StockXOrderStatus;
  createdAt?: string;
  updatedAt?: string;
  inventoryType?: StockXInventoryType;
  product?: StockXListingProduct | null;
  variant?: StockXListingVariant | null;
  authenticationDetails?: StockXAuthenticationDetails | null;
  payout?: StockXPayout | null;
  initiatedShipments?: Array<{
    shipByDate?: string | null;
    trackingNumber?: string | null;
    trackingUrl?: string | null;
    carrierCode?: string | null;
    shippingLabelUrl?: string | null;
    shippingDocumentUrl?: string | null;
  }> | null;
}

// --- Product / Search ---

export interface StockXProductAttributes {
  gender?: string | null;
  season?: string | null;
  releaseDate?: string | null;
  retailPrice?: number | null;
  colorway?: string | null;
  color?: string | null;
}

export interface StockXProductVariant {
  variantId?: string;
  variantName?: string;
  variantValue?: string;
}

export interface StockXProduct {
  productId: string;
  urlKey: string;
  styleId?: string | null;
  productType: string;
  title?: string | null;
  brand?: string | null;
  productAttributes: StockXProductAttributes;
  variants?: StockXProductVariant[];
}

// --- Pagination (flat, matching StockX API) ---

export interface StockXPagination {
  count: number;
  pageSize: number;
  pageNumber: number;
  hasNextPage: boolean;
}

// --- Token response ---

export interface StockXTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  id_token?: string;
  scope?: string;
}

// --- Create listing input ---

export interface StockXCreateListingInput {
  variantId: string;
  amount: string;
  currencyCode?: StockXCurrencyCode;
  active?: boolean;
}

// --- Update listing input ---

export interface StockXUpdateListingInput {
  amount?: string;
  currencyCode?: StockXCurrencyCode;
}
