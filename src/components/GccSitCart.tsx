import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, ShieldCheck, ShoppingBag, Ticket, Trash2 } from "lucide-react";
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
    <form onSubmit={submit} onChange={() => validation.reset()} className="cart-surface grid gap-4 rounded-3xl border border-violet-100 p-4 shadow-[0_12px_32px_rgba(108,92,231,0.12)] sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F0E9FF] text-[#6C5CE7]"><ShieldCheck aria-hidden className="size-5" /></span>
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold leading-tight text-[#30234F]">Review {item.name}</h2>
          <p className="mt-1 text-sm text-[#675888]">Use the same contact for billing and delivery.</p>
        </div>
      </div>
      <fieldset disabled={validation.isPending} className="grid gap-3 sm:grid-cols-2">
        {contactFields.map(({ key, label, max }) => (
          <label key={key} className="grid gap-1.5 text-sm font-medium text-[#30234F]">
            {label}
            <Input name={key} required={key !== "line2"} maxLength={max}
              type={key === "email" ? "email" : key === "telephone" ? "tel" : "text"} className="h-11 rounded-xl border-violet-100 bg-[#FBF9FF]" />
          </label>
        ))}
        <Button type="submit" className="cart-gradient-fill mt-1 h-11 rounded-xl border-0 font-semibold shadow-md shadow-violet-200 sm:col-span-2">
          {validation.isPending && <Loader2 className="animate-spin" />}
          {validation.isPending ? "Validating…" : "Validate with Pine Labs"}
        </Button>
      </fieldset>
      {validation.data && (
        <div role="status" className="flex items-start gap-2 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-900">
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
          <p>Pine Labs validated the selection. <strong>Voucher face value: {validation.data.currency} {validation.data.faceValueTotal}.</strong></p>
        </div>
      )}
      {validation.isError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{
        isAxiosError<{ message?: string }>(validation.error) && validation.error.response?.status === 422
          ? validation.error.response.data?.message ?? "Pine Labs rejected this selection."
          : "SIT validation is unavailable. Payment remains disabled."
      }</p>}
      <p className="text-center text-xs text-[#675888]">Payment and order submission are disabled.</p>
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
    <div className="cart-color-system flex min-h-screen flex-col bg-[#F6F3FC] pb-20 lg:pb-0">
      <Header />
      <main className="mx-auto grid w-full max-w-3xl flex-1 content-start gap-4 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button asChild variant="ghost" className="-ml-2 rounded-xl text-[#5636AE]"><Link href="/brands"><ArrowLeft /> Continue shopping</Link></Button>
          <Button asChild variant="outline" className="rounded-full border-violet-200 bg-white text-[#5636AE]"><Link href="/cart">India cart</Link></Button>
        </div>
        <div className="flex items-center gap-3 rounded-3xl border border-violet-100 bg-gradient-to-br from-[#F0E7FF] via-[#F8F5FF] to-white px-5 py-4 shadow-[0_8px_24px_rgba(108,92,231,0.10)]">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-[#6C5CE7] shadow-sm"><ShoppingBag aria-hidden className="size-5" /></span>
          <h1 className="text-2xl font-semibold text-[#30234F]">SIT cart</h1>
        </div>
        {markets.isPending && <p role="status" className="flex items-center gap-2 rounded-2xl bg-white p-5 text-sm text-[#675888]"><Loader2 className="size-4 animate-spin text-[#6C5CE7]" /> Checking SIT access…</p>}
        {(markets.isError || markets.data?.length === 0) && <p role="status" className="rounded-2xl bg-white p-5 text-sm text-[#675888]">The SIT cart is unavailable for this session.</p>}
        {!!markets.data?.length && eligible.length === 0 && (
          <section className="cart-surface grid justify-items-center gap-3 rounded-3xl border border-violet-100 p-8 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#F0E9FF] text-[#6C5CE7]"><Ticket aria-hidden className="size-6" /></span>
            <p className="font-medium text-[#30234F]">No SIT vouchers in your cart.</p>
            <Button asChild variant="outline" className="rounded-xl border-violet-200 text-[#5636AE]"><Link href="/brands">Browse vouchers <ArrowRight /></Link></Button>
          </section>
        )}
        {eligible.map((item) => {
          const key = draftKey(item);
          return (
            <section key={key} className={`cart-surface grid gap-4 rounded-3xl border p-4 shadow-[0_12px_32px_rgba(108,92,231,0.12)] sm:p-5 ${draft === item ? "border-violet-300" : "border-violet-100"}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F0E9FF] text-[#6C5CE7]"><Ticket aria-hidden className="size-5" /></span>
                  <div className="min-w-0">
                    <h2 className="break-words font-semibold text-[#30234F]">{item.name}</h2>
                    <p className="mt-1 break-words text-xs text-[#675888]">{item.country} · {item.sku}</p>
                  </div>
                </div>
                <p className="shrink-0 text-right text-sm font-semibold tabular-nums text-[#36216B]">{item.currency} {item.denomination}<span className="block text-xs font-normal text-[#675888]">each</span></p>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-violet-100 pt-3">
                <label className="flex items-center gap-2 text-sm font-medium text-[#30234F]">Quantity <Input type="number" min="1" step="1" value={item.quantity} className="h-9 w-16 rounded-xl border-violet-100 bg-[#FBF9FF]"
                  onChange={(event) => {
                    const quantity = event.target.valueAsNumber;
                    if (Number.isSafeInteger(quantity) && quantity > 0) {
                      update(items.map((current) => draftKey(current) === key ? { ...current, quantity } : current));
                    }
                  }} /></label>
                <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${item.name}`} className="rounded-xl text-[#675888] hover:text-red-700" onClick={() => update(items.filter((current) => draftKey(current) !== key))}><Trash2 /></Button>
                <Button type="button" variant="outline" size="sm" className="ml-auto rounded-xl border-violet-200 text-[#5636AE]" onClick={() => setSelected(key)}>Review selection <ArrowRight /></Button>
              </div>
            </section>
          );
        })}
        {eligible.length > 1 && <p className="text-sm text-[#675888]">Review each voucher separately by currency and market.</p>}
        {draft && <SitReview key={`${selected}/${draft.quantity}`} item={draft} />}
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
