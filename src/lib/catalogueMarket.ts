import { useSyncExternalStore } from "react";

export const catalogueMarkets = {
  IN: { label: "India", currency: "INR", numericCurrency: 356 },
  AE: { label: "United Arab Emirates", currency: "AED", numericCurrency: 784 },
  OM: { label: "Oman", currency: "OMR", numericCurrency: 512 },
  SA: { label: "Saudi Arabia", currency: "SAR", numericCurrency: 682 },
} as const;

export type CatalogueMarket = keyof typeof catalogueMarkets;
export type GccMarket = Exclude<CatalogueMarket, "IN">;

export function isCatalogueMarket(value: unknown): value is CatalogueMarket {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(catalogueMarkets, value);
}

export function isGccSitMarket(market: string): market is GccMarket {
  return market === "AE" || market === "OM" || market === "SA";
}
const key = "gift360.catalogue.market";
const changed = "gift360:catalogue-market";

export function getCatalogueMarket(): CatalogueMarket {
  const market = localStorage.getItem(key);
  return isCatalogueMarket(market) ? market : "IN";
}

export function setCatalogueMarket(market: CatalogueMarket) {
  localStorage.setItem(key, market);
  window.dispatchEvent(new Event(changed));
}

function subscribe(onChange: () => void) {
  window.addEventListener(changed, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(changed, onChange);
    window.removeEventListener("storage", onChange);
  };
}

export function useCatalogueMarket(): CatalogueMarket {
  return useSyncExternalStore<CatalogueMarket>(subscribe, getCatalogueMarket, () => "IN");
}
