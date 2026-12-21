import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { Link, useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, ShieldCheck, ShoppingBag, Ticket, Trash2 } from "lucide-react";
import { brandApi } from "@/lib/valuedesignApi";
import { initiateBackendPayment } from "@/api/paymentApi";
import PayUsingSheet from "@/components/PayUsingSheet";
import { catalogueMarkets, setCatalogueMarket, type GccMarket } from "@/lib/catalogueMarket";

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

type ValidationResult = {
  currency: string;
  faceValueTotal: string;
  payableQuote?: { id?: string; amount: string; currency: string } | null;
};

function GccPayment({ item, quoteId, amount, currency }: { item: Draft; quoteId: string; amount: string; currency: string }) {
  const isInrPayment = currency.toUpperCase() === "INR";
  const [method, setMethod] = useState(isInrPayment ? "UPI" : "CC");
  const [upiOrder, setUpiOrder] = useState<string>();
  const availability = useQuery({
    queryKey: ["gcc-payment-availability"],
    queryFn: async ({ signal }) => (await brandApi.get<{ enabled: boolean }>("/v1/gcc/checkout/availability", { signal })).data,
    retry: false,
  });
  const payment = useMutation({
    mutationFn: async (selected: string) => {
      if (!isInrPayment && selected !== "CC" && selected !== "DC") {
        throw new Error("Select a supported card payment method.");
      }
      const { data } = await brandApi.post<{ orderNumber: string }>("/v1/gcc/checkout/prepare",
        { quoteId, market: item.country, brandId: item.brandId });
      if (selected === "UPI") {
        setUpiOrder(data.orderNumber);
        return;
      }
      const result = await initiateBackendPayment(data.orderNumber, false, selected);
      const url = result.payment_url ?? result.paymentUrl;
      if (!result.status || !url) throw new Error("Payment could not be started.");
      window.location.assign(url);
    },
  });

  if (availability.isPending) return null;
  if (availability.isError) return <div role="alert">Payment availability could not be checked. <Button onClick={() => availability.refetch()}>Retry</Button></div>;
  if (!availability.data?.enabled) return <p>Payment is unavailable for this market.</p>;
  if (isInrPayment && upiOrder) return <PayUsingSheet open orderNumber={upiOrder} cashAmount={Number(amount)}
    methods={[]} amountLabel={`${currency} ${amount}`} onClose={() => setUpiOrder(undefined)}
    onLeavePending={() => window.location.assign("/orders")} onPaid={() => window.location.assign("/orders")}
    onCardMethod={code => { setUpiOrder(undefined); payment.mutate(code); }} />;
  return (
    <div className="grid gap-2">
      <label className="grid gap-1">Payment method
        <select value={method} onChange={(event) => setMethod(event.target.value)} disabled={payment.isPending}>
          {isInrPayment && <option value="UPI">UPI</option>}
          <option value="CC">Credit card</option>
          <option value="DC">Debit card</option>
          {isInrPayment && <option value="NB">Net banking</option>}
        </select>
      </label>
      <Button disabled={payment.isPending} onClick={() => payment.mutate(method)}>Continue to payment</Button>
      {payment.isError && <p role="alert">Payment could not be started. Review your selection and try again.</p>}
    </div>
  );
}

function SitReview({ item, clientId }: { item: Draft; clientId: string }) {
  const validation = useQuery({
    queryKey: ["gcc-review", clientId, draftKey(item), item.quantity],
    queryFn: async ({ signal }) => {
      const response = await brandApi.post<ValidationResult>(
        `/v1/catalogue/sit/${encodeURIComponent(item.country)}/brands/${encodeURIComponent(item.brandId)}/validate`,
        { denomination: item.denomination, quantity: item.quantity },
        { signal },
      );
      if (response.status !== 200 || response.data.currency !== item.currency
        || typeof response.data.faceValueTotal !== "string") {
        throw new Error("Unexpected checkout review response");
      }
      return response.data;
    },
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  return (
    <section className="cart-surface grid gap-4 rounded-3xl border border-violet-100 p-4 shadow-[0_12px_32px_rgba(108,92,231,0.12)] sm:p-6">
      <div className="flex items-start gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#F0E9FF] text-[#6C5CE7]"><ShieldCheck aria-hidden className="size-5" /></span><h2 className="break-words text-lg font-semibold leading-tight text-[#30234F]">Review {item.name}</h2></div>
      {validation.isPending && <p role="status" className="flex items-center gap-2 text-sm text-[#675888]"><Loader2 aria-hidden className="size-4 animate-spin" /> Checking voucher availability…</p>}
      {validation.isSuccess && (
        <div role="status" className="grid gap-1 rounded-2xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-900">
          <p className="flex items-center gap-2"><CheckCircle2 aria-hidden className="size-4 shrink-0" />{item.country === "AE" ? "Voucher selection checked." : "Pine Labs validated the selection."}</p>
          <dl className="grid grid-cols-2 gap-1">
            <dt>Voucher face value</dt>
            <dd>{validation.data.currency} {validation.data.faceValueTotal}</dd>
            <dt>Customer payable</dt>
            <dd>{validation.data.payableQuote
              ? `${validation.data.payableQuote.currency} ${validation.data.payableQuote.amount}`
              : "Quote unavailable"}</dd>
          </dl>
          {validation.data.payableQuote?.id
            ? <GccPayment key={validation.data.payableQuote.id} item={item} quoteId={validation.data.payableQuote.id} amount={validation.data.payableQuote.amount} currency={validation.data.payableQuote.currency} />
            : <p>Payment is unavailable for this market.</p>}
        </div>
      )}
      {validation.isError && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{
        isAxiosError<{ message?: string }>(validation.error)
          && [422, 503].includes(validation.error.response?.status ?? 0)
          ? validation.error.response?.data?.message ?? "Voucher validation is unavailable."
          : "Voucher validation is unavailable."
      }</p>}
    </section>
  );
}

export default function GccSitCart({ clientId, review, country }: { clientId: string; review?: string; country?: GccMarket }) {
  const [, navigate] = useLocation();
  const [items, setItems] = useState(() => readDrafts(clientId));
  const [selected, setSelected] = useState<string>();
  const markets = useQuery({
    queryKey: ["sit-catalogue-markets", clientId],
    queryFn: async ({ signal }) => (await brandApi.get<string[]>("/v1/catalogue/sit/markets", { signal })).data,
    retry: false,
  });
  const eligible = items.filter((item) => markets.data?.includes(item.country)
    && (country ? item.country === country : item.country !== "AE"));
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
          {country
            ? <Button variant="outline" onClick={() => { setCatalogueMarket("IN"); navigate("/cart"); }}>Switch to India cart</Button>
            : <Button asChild variant="outline"><Link href="/cart">India cart</Link></Button>}
        </div>
        <div className="flex items-center gap-3 rounded-3xl border border-violet-100 bg-gradient-to-br from-[#F0E7FF] via-[#F8F5FF] to-white px-5 py-4 shadow-[0_8px_24px_rgba(108,92,231,0.10)]">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-white text-[#6C5CE7] shadow-sm"><ShoppingBag aria-hidden className="size-5" /></span>
          <h1 className="text-2xl font-semibold text-[#30234F]">{country ? `${catalogueMarkets[country].label} cart` : "SIT cart"}</h1>
        </div>
        {markets.isPending && <p role="status" className="flex items-center gap-2 rounded-2xl bg-white p-5 text-sm text-[#675888]"><Loader2 className="size-4 animate-spin text-[#6C5CE7]" /> Checking cart access…</p>}
        {(markets.isError || markets.data?.length === 0) && <p role="status" className="rounded-2xl bg-white p-5 text-sm text-[#675888]">The cart is unavailable for this session.</p>}
        {!!markets.data?.length && eligible.length === 0 && (
          <section className="cart-surface grid justify-items-center gap-3 rounded-3xl border border-violet-100 p-8 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-[#F0E9FF] text-[#6C5CE7]"><Ticket aria-hidden className="size-6" /></span>
            <p className="font-medium text-[#30234F]">No vouchers in your cart.</p>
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
                    {item.country !== "AE" && <p className="mt-1 break-words text-xs text-[#675888]">{item.country} · {item.sku}</p>}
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
        {draft && <SitReview key={`${selected}/${draft.quantity}`} item={draft} clientId={clientId} />}
      </main>
      <Footer />
      <MobileBottomNav />
    </div>
  );
}
