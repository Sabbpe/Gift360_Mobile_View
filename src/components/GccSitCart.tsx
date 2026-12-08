import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link } from "wouter";
import Header from "@/components/Header";
import { brandApi } from "@/lib/valuedesignApi";

type Draft = {
  brandId: string;
  name: string;
  sku: string;
  country: string;
  currency: string;
  denomination: string;
  quantity: number;
};

const storageKey = (clientId: string) => `gift360.gcc.sit-cart.${clientId}`;
const draftKey = (item: Draft) => `${item.country}/${item.brandId}/${item.denomination}`;
const readDrafts = (clientId: string): Draft[] => {
  try {
    const items: unknown = JSON.parse(localStorage.getItem(storageKey(clientId)) ?? "[]");
    return Array.isArray(items) ? items.filter((item): item is Draft =>
      item && typeof item === "object"
      && ["brandId", "name", "sku", "country", "currency", "denomination"].every((key) => typeof item[key] === "string")
      && Number.isSafeInteger(item.quantity) && item.quantity > 0) : [];
  } catch {
    return [];
  }
};

export function saveGccSitDraft(clientId: string, draft: Draft) {
  const retained = readDrafts(clientId).filter((item) => draftKey(item) !== draftKey(draft));
  localStorage.setItem(storageKey(clientId), JSON.stringify([...retained, draft]));
  return draftKey(draft);
}

type Contact = {
  firstname: string; lastname: string; email: string; telephone: string; line1: string;
  line2: string; city: string; region: string; country: string; postcode: string;
};

const contactFields: { key: keyof Contact; label: string; max: number }[] = [
  { key: "firstname", label: "First name", max: 80 }, { key: "lastname", label: "Last name", max: 80 },
  { key: "email", label: "Email", max: 254 }, { key: "telephone", label: "Phone", max: 16 },
  { key: "line1", label: "Address", max: 150 }, { key: "line2", label: "Address line 2 (optional)", max: 150 },
  { key: "city", label: "City", max: 80 }, { key: "region", label: "Region", max: 80 },
  { key: "country", label: "Billing country code", max: 2 }, { key: "postcode", label: "Postal code", max: 20 },
];

function SitReview({ item }: { item: Draft }) {
  const validation = useMutation({
    mutationFn: async (contact: Contact) => (await brandApi.post<{ currency: string; faceValueTotal: string }>(
      `/v1/catalogue/sit/${encodeURIComponent(item.country)}/brands/${encodeURIComponent(item.brandId)}/validate`,
      { denomination: item.denomination, quantity: item.quantity, contact },
    )).data,
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (validation.isPending) return;
    const fields = new FormData(event.currentTarget);
    const contact = Object.fromEntries(contactFields.map(({ key }) => [key, String(fields.get(key) ?? "").trim()])) as Contact;
    contact.country = contact.country.toUpperCase();
    validation.mutate(contact);
  }

  return (
    <form onSubmit={submit} onChange={() => validation.reset()} className="grid gap-3 rounded-2xl border bg-white p-4">
      <h2 className="font-semibold">Review {item.name}</h2>
      <p className="text-sm">Billing and delivery use the same contact for this SIT validation.</p>
      <fieldset disabled={validation.isPending} className="grid gap-2 sm:grid-cols-2">
        {contactFields.map(({ key, label, max }) => (
          <label key={key} className="grid gap-1 text-sm">
            {label}
            <input name={key} required={key !== "line2"} maxLength={max}
              type={key === "email" ? "email" : key === "telephone" ? "tel" : "text"} className="rounded border p-2" />
          </label>
        ))}
        <button type="submit" className="rounded border p-2 sm:col-span-2">
          {validation.isPending ? "Validating…" : "Validate with Pine Labs"}
        </button>
      </fieldset>
      {validation.data && <p role="status">Pine Labs validated the selection. Voucher face value: {validation.data.currency} {validation.data.faceValueTotal}.</p>}
      {validation.isError && <p role="alert">{
        isAxiosError<{ message?: string }>(validation.error) && validation.error.response?.status === 422
          ? validation.error.response.data?.message ?? "Pine Labs rejected this selection."
          : "SIT validation is unavailable. Payment remains disabled."
      }</p>}
      <p className="text-sm text-gray-600">Payment and order submission are disabled.</p>
    </form>
  );
}

export default function GccSitCart({ clientId, review }: { clientId: string; review?: string }) {
  const [items, setItems] = useState(() => readDrafts(clientId));
  const [selected, setSelected] = useState<string>();
  const markets = useQuery({
    queryKey: ["sit-catalogue-markets", clientId],
    queryFn: async ({ signal }) => (await brandApi.get<string[]>("/v1/catalogue/sit/markets", { signal })).data,
    retry: false,
  });
  const eligible = items.filter((item) => markets.data?.includes(item.country));
  const draft = eligible.find((item) => draftKey(item) === (selected ?? review));
  function update(next: Draft[]) {
    localStorage.setItem(storageKey(clientId), JSON.stringify(next));
    setItems(next);
  }

  return (
    <>
      <Header />
      <main className="mx-auto grid max-w-3xl gap-4 px-4 py-6">
        <div className="flex flex-wrap gap-4"><Link href="/brands">Continue shopping</Link><Link href="/cart">India cart</Link></div>
        <h1 className="text-xl font-semibold">SIT cart</h1>
        {markets.isPending && <p role="status">Checking SIT access…</p>}
        {(markets.isError || markets.data?.length === 0) && <p role="status">The SIT cart is unavailable for this session.</p>}
        {!!markets.data?.length && eligible.length === 0 && <p>No SIT vouchers in your cart.</p>}
        {eligible.map((item) => {
          const key = draftKey(item);
          return (
            <section key={key} className="grid gap-2 rounded-2xl border bg-white p-4">
              <h2 className="font-semibold">{item.name}</h2>
              <p>{item.country} · {item.sku} · {item.currency} {item.denomination} each</p>
              <div className="flex items-center gap-3">
                <label>Quantity <input type="number" min="1" step="1" value={item.quantity} className="w-20 rounded border p-1"
                  onChange={(event) => {
                    const quantity = event.target.valueAsNumber;
                    if (Number.isSafeInteger(quantity) && quantity > 0) {
                      update(items.map((current) => draftKey(current) === key ? { ...current, quantity } : current));
                    }
                  }} /></label>
                <button type="button" className="underline" onClick={() => update(items.filter((current) => draftKey(current) !== key))}>Remove</button>
                <button type="button" className="rounded border px-3 py-1" onClick={() => setSelected(key)}>Review selection</button>
              </div>
            </section>
          );
        })}
        {eligible.length > 1 && <p className="text-sm">Review each voucher separately. SIT orders do not combine currencies or markets.</p>}
        {draft && <SitReview key={`${selected}/${draft.quantity}`} item={draft} />}
      </main>
    </>
  );
}
