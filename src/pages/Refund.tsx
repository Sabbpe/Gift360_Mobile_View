import { LegalDocument, LegalParagraph, LegalSection } from "@/components/LegalDocument";

export default function Refund() {
  return (
    <LegalDocument title="Refund and Cancellation Policy" effectiveDate="18 December 2026">
      <LegalSection title="Digital Voucher Sales">
        <LegalParagraph>Vouchers are digital goods delivered instantly. All sales are final. There is no cancellation, return, exchange, or refund once a Voucher is generated or delivered, except where payment was debited but no Voucher was delivered; the Brand or Distribution Partner confirms a wholly unused Voucher is invalid or non-functional through no act of yours; or a refund is required by law.</LegalParagraph>
      </LegalSection>
      <LegalSection title="Refund Requests">
        <LegalParagraph>Request a refund within 7 days of purchase by emailing <a className="text-blue-600 underline" href="mailto:gift360@gift360.io">gift360@gift360.io</a> with your order ID. We review requests and confirm eligibility. Approved refunds are made only to the original payment source within 7 to 10 working days of approval, subject to Payment Partner timelines.</LegalParagraph>
      </LegalSection>
      <LegalSection title="Gifting and Account Deletion">
        <LegalParagraph>A delivered Voucher cannot be recalled, cancelled, or refunded. Deleting your account does not cancel, refund, or reverse any Voucher already purchased or delivered, whether used or unused.</LegalParagraph>
      </LegalSection>
      <LegalSection title="Contact and Support">
        <LegalParagraph>For support, email gift360@gift360.io, Monday to Friday, 10:00 AM to 6:00 PM IST.</LegalParagraph>
      </LegalSection>
    </LegalDocument>
  );
}
