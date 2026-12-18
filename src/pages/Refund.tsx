import { LegalDocument, LegalParagraph, LegalSection } from "@/components/LegalDocument";

export default function Refund() {
  return (
    <LegalDocument title="Refund and Cancellation Policy" effectiveDate="18 December 2026">
      <LegalSection title="8. Gifting and Third-Party Recipients">
        <LegalParagraph>8.2 A delivered Voucher cannot be recalled, cancelled or refunded.</LegalParagraph>
      </LegalSection>
      <LegalSection title="11. No Cancellation, Return or Refund">
        <LegalParagraph>11.1 Vouchers are digital goods delivered instantly. All sales are final. There is no cancellation, return, exchange or refund once a Voucher is generated or delivered, except: (a) payment was debited but no Voucher was delivered; (b) the Voucher is confirmed by the Brand or Distribution Partner as invalid or non-functional through no act of yours and is wholly unused; or (c) refund is required by law.</LegalParagraph>
        <LegalParagraph>11.2 Approved refunds are made only to the original payment source within 7 to 10 working days of approval. Refund requests must be made within 7 days of purchase to gift360@gift360.io with the order ID.</LegalParagraph>
      </LegalSection>
      <LegalSection title="19. Grievance Redressal">
        <LegalParagraph>19.1 Support: gift360@gift360.io | Monday to Friday, 10:00 AM to 6:00 PM IST.</LegalParagraph>
      </LegalSection>
    </LegalDocument>
  );
}
