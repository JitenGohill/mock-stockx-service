import type { StockXListingUI } from "../hooks/useListings";
import { StatusBadge } from "./StatusBadge";

interface ListingCardProps {
  listing: StockXListingUI;
}

function formatDate(iso?: string): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function ListingCard({ listing }: ListingCardProps) {
  const productName = listing.product?.productName;
  const variantName = listing.variant?.variantName;

  return (
    <div
      style={{
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "20px",
        backgroundColor: "#fff",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        transition: "box-shadow 0.15s",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.06)";
      }}
    >
      {/* Header row */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontSize: "16px",
              fontWeight: 600,
              color: "#111827",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {productName ?? `Listing ${listing.listingId.substring(0, 8)}`}
          </div>
          {variantName && (
            <div style={{ fontSize: "13px", color: "#6b7280", marginTop: "2px" }}>
              Size: {variantName}
            </div>
          )}
        </div>
        <StatusBadge status={listing.status ?? "UNKNOWN"} />
      </div>

      {/* Details grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "8px",
          fontSize: "13px",
        }}
      >
        <div>
          <span style={{ color: "#6b7280" }}>Ask: </span>
          <span style={{ fontWeight: 600, color: "#111827" }}>
            ${listing.amount ?? listing.ask?.amount ?? "—"}
          </span>
        </div>
        <div>
          <span style={{ color: "#6b7280" }}>Currency: </span>
          <span style={{ color: "#111827" }}>{listing.currencyCode ?? "USD"}</span>
        </div>
        <div>
          <span style={{ color: "#6b7280" }}>Type: </span>
          <span style={{ color: "#111827" }}>{listing.inventoryType ?? "STANDARD"}</span>
        </div>
        {listing.product?.styleId && (
          <div>
            <span style={{ color: "#6b7280" }}>Style: </span>
            <span style={{ color: "#111827", fontFamily: "monospace", fontSize: "11px" }}>
              {listing.product.styleId}
            </span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          fontSize: "11px",
          color: "#9ca3af",
          borderTop: "1px solid #f3f4f6",
          paddingTop: "8px",
          display: "flex",
          justifyContent: "space-between",
        }}
      >
        <span>ID: {listing.listingId.substring(0, 8)}</span>
        <span>{formatDate(listing.createdAt)}</span>
      </div>
    </div>
  );
}
