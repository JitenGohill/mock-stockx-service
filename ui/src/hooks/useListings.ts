import { useState, useEffect, useCallback } from "react";

export interface StockXListingUI {
  listingId: string;
  status?: string;
  amount?: string | null;
  currencyCode?: string;
  inventoryType?: string;
  createdAt?: string;
  updatedAt?: string;
  product?: {
    productId?: string;
    productName?: string;
    styleId?: string;
    productType?: string;
  } | null;
  variant?: {
    variantId?: string;
    variantName?: string;
  } | null;
  ask?: {
    askId?: string;
    amount?: string;
  } | null;
}

interface UseListingsResult {
  listings: StockXListingUI[];
  loading: boolean;
  error: string | null;
  refresh: () => void;
}

export function useListings(pollIntervalMs = 5000): UseListingsResult {
  const [listings, setListings] = useState<StockXListingUI[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchListings = useCallback(async () => {
    try {
      const res = await fetch("/v2/selling/listings?pageSize=100&pageNumber=1");
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setListings(data.listings ?? []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings();
    const interval = setInterval(fetchListings, pollIntervalMs);
    return () => clearInterval(interval);
  }, [fetchListings, pollIntervalMs]);

  return { listings, loading, error, refresh: fetchListings };
}
