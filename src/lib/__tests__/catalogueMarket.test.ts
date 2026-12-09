// @vitest-environment jsdom

import { beforeEach as setupStorage, afterEach as restoreStorage, vi as storageMock } from "vitest";

setupStorage(() => {
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(String(key)) ?? null,
    setItem: (key, value) => { values.set(String(key), String(value)); },
    removeItem: (key) => { values.delete(String(key)); },
    key: (index) => Array.from(values.keys())[index] ?? null,
  };
  storageMock.stubGlobal("localStorage", storage);
});

restoreStorage(() => {
  storageMock.unstubAllGlobals();
});

import { afterEach, describe, expect, it } from "vitest";
import { catalogueMarkets, getCatalogueMarket, isCatalogueMarket, setCatalogueMarket, type CatalogueMarket } from "../catalogueMarket";

describe("GCC shopping country", () => {
  afterEach(() => localStorage.clear());

  it.each(["IN", "AE", "OM", "SA"] as CatalogueMarket[])("persists %s", (market) => {
    setCatalogueMarket(market);
    expect(getCatalogueMarket()).toBe(market);
  });

  it("uses the matching regional currency and rejects invalid markets", () => {
    expect(catalogueMarkets.AE.currency).toBe("AED");
    expect(catalogueMarkets.OM.currency).toBe("OMR");
    expect(catalogueMarkets.SA.currency).toBe("SAR");
    for (const value of ["XX", "constructor", "__proto__", null]) expect(isCatalogueMarket(value)).toBe(false);
    localStorage.setItem("gift360.catalogue.market", "XX");
    expect(getCatalogueMarket()).toBe("IN");
  });
});
