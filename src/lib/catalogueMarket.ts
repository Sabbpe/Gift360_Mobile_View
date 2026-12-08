import { useSyncExternalStore } from "react";

export const catalogueMarkets = {
  IN: { label: "India", currency: "INR", numericCurrency: 356 },
  AE: { label: "United Arab Emirates", currency: "AED", numericCurrency: 784 },
} as const;

export type CatalogueMarket = keyof typeof catalogueMarkets;
const key = "gift360.catalogue.market";
const changed = "gift360:catalogue-market";

export function getCatalogueMarket(): CatalogueMarket {
  return localStorage.getItem(key) === "AE" ? "AE" : "IN";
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

export function useCatalogueMarket() {
  return useSyncExternalStore(subscribe, getCatalogueMarket, () => "IN");
}
