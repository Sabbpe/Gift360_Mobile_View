import { catalogueMarkets, isCatalogueMarket, setCatalogueMarket, useCatalogueMarket } from "@/lib/catalogueMarket";

export default function ShoppingMarketSelect() {
  const market = useCatalogueMarket();

  return (
    <label className="mb-2 grid gap-1 text-xs font-medium">
      Shopping country
      <select
        aria-label="Shopping country"
        className="h-9 rounded-[10px] border border-[#D9D9D9] bg-white px-2.5"
        value={market}
        onChange={(event) => {
          if (isCatalogueMarket(event.target.value)) setCatalogueMarket(event.target.value);
        }}
      >
        {Object.entries(catalogueMarkets).map(([code, country]) => (
          <option key={code} value={code}>{country.label}</option>
        ))}
      </select>
    </label>
  );
}
