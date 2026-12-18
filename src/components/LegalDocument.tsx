import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "wouter";

type LegalDocumentProps = {
  title: string;
  effectiveDate?: string;
  children: ReactNode;
};

export function LegalDocument({ title, effectiveDate, children }: LegalDocumentProps) {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-8">
        <Link href="/" className="mb-6 inline-flex items-center gap-2 rounded-md border px-4 py-2">
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>
        <article className="rounded-lg bg-white p-6 shadow-lg sm:p-8">
          <h1 className="mb-2 text-3xl font-bold">{title}</h1>
          {effectiveDate && <p className="mb-6 text-sm text-gray-600">Effective date: {effectiveDate}</p>}
          <p className="mb-6 rounded-md border-l-4 border-amber-500 bg-amber-50 p-3 text-sm text-gray-700">
            Draft for review by Indian counsel before publication.
          </p>
          <div className="prose max-w-none space-y-6">{children}</div>
        </article>
      </div>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function LegalParagraph({ children }: { children: ReactNode }) {
  return <p className="leading-relaxed text-gray-700">{children}</p>;
}

export function LegalList({ children }: { children: ReactNode }) {
  return <ul className="list-disc space-y-2 pl-6 text-gray-700">{children}</ul>;
}
