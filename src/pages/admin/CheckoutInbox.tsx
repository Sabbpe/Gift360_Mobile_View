import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { giftcardApiClient } from "@/lib/valuedesignApi";

type Incident = {
  id: string; suffix: string; reason: string; origin: string; last_seen: string;
  expected_minor: number | null; observed_minor: number | null; currency: string;
  occurrences: number; delivery: string;
};
type Inbox = { items: Incident[]; count: number; canReview: boolean };
const endpoint = "/orders/admin/checkout-incidents";
const amount = (minor: number | null) => minor == null ? "unknown" : (minor / 100).toFixed(2);

export default function CheckoutInbox() {
  const [history, setHistory] = useState(false);
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState(false);
  const inbox = useQuery({
    queryKey: ["checkout-incidents", history, page],
    queryFn: async ({ signal }) => (await giftcardApiClient.get<Inbox>(endpoint, {
      params: { history, page }, signal
    })).data,
    enabled: !!localStorage.getItem("authUser"),
    retry: false,
    gcTime: 0,
    refetchInterval: 30000,
    refetchIntervalInBackground: false
  });
  const ack = useMutation({
    mutationFn: (id: string) => giftcardApiClient.post(endpoint + "/" + id + "/acknowledge"),
    onSuccess: () => { void inbox.refetch(); }
  });
  if (inbox.isError || inbox.fetchStatus === "idle" && !inbox.data)
    return <p className="mb-4">Checkout alerts unavailable. An authorized account is required.</p>;
  if (!inbox.data) return null;
  const { items, count, canReview } = inbox.data;
  return <section className="mb-4 rounded-lg border bg-white p-4">
    <button aria-expanded={open} onClick={() => setOpen(!open)} className="font-semibold">
      Checkout alerts ({count} unread)
    </button>
    {open && <div className="space-y-3">
      <button className="underline" onClick={() => { setHistory(!history); setPage(0); }}>
        {history ? "Show unread" : "Show acknowledged"}
      </button>
      {items.map(i => <article key={i.id} className="border-t py-2 text-sm">
        <strong>{i.reason === "FEE_SHORTFALL" ? "Medium" : "High"} ? {i.reason} ? Order ...{i.suffix}</strong>
        <p>{i.origin} ? {new Date(i.last_seen).toLocaleString()} ? {i.occurrences} reports</p>
        <p>{i.currency} expected {amount(i.expected_minor)}, observed {amount(i.observed_minor)} ? Email {i.delivery}</p>
        {!history && canReview && <button className="underline" disabled={ack.isPending}
          onClick={() => ack.mutate(i.id)}>Acknowledge</button>}
      </article>)}
      {ack.isError && <p role="alert">Acknowledgement failed. Try again.</p>}
      <button disabled={!page} onClick={() => setPage(page - 1)}>Previous</button>
      <button className="ml-4" disabled={items.length < 20} onClick={() => setPage(page + 1)}>Next</button>
    </div>}
  </section>;
}
