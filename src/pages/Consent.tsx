import { LegalDocument, LegalParagraph, LegalSection } from "@/components/LegalDocument";

const tableClass = "w-full border-collapse text-left text-sm text-gray-700";
const cellClass = "border border-gray-300 p-2 align-top";

export default function Consent() {
  return (
    <LegalDocument title="PART 3 – CONSENT FRAMEWORK">
      <LegalSection title="1. Principles">
        <LegalParagraph>Consent is free, specific, informed, unconditional and unambiguous, given by a clear affirmative action, and limited to the personal data necessary for the stated purpose. Each purpose has its own consent. Withdrawal is as easy as giving consent. Consent records are kept as evidence.</LegalParagraph>
      </LegalSection>
      <LegalSection title="2. Consent Notice (shown before data is collected; available in English)">
        <blockquote className="border-l-4 border-gray-300 pl-4 text-gray-700">
          <p><strong>Your data, your choice.</strong> One78 SabbPe Technology Solutions India Pvt. Ltd. (Gift360) will process your name, mobile number, email, order and device details to create your account, process payments, deliver Vouchers, prevent fraud and meet legal requirements. We share it with Distribution Partners, Payment Partners and service providers only as needed. You can access, correct, erase your data or withdraw consent at any time at Settings → Privacy or privacy@sabbpe.com. Complaints: Suresh S, CFO, privacy@sabbpe.com; Data Protection Board of India. Read the full Privacy Policy and Terms at www.gift360.io.</p>
        </blockquote>
      </LegalSection>
      <LegalSection title="3. Consent Items (separate, unticked boxes)">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead><tr><th className={cellClass}>#</th><th className={cellClass}>Consent</th><th className={cellClass}>Mandatory?</th><th className={cellClass}>Wording</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>1</td><td className={cellClass}>Terms and Privacy</td><td className={cellClass}>Yes, to create an account</td><td className={cellClass}>“I have read and agree to the Terms of Use and Privacy Policy of Gift360 and consent to processing of my personal data for account creation, orders, payments, delivery of Vouchers, fraud prevention and legal compliance.”</td></tr>
              <tr><td className={cellClass}>2</td><td className={cellClass}>Recipient data</td><td className={cellClass}>Yes, only when gifting</td><td className={cellClass}>“I confirm I have the Recipient’s consent to share their contact details with Gift360 solely to deliver this Voucher.”</td></tr>
              <tr><td className={cellClass}>3</td><td className={cellClass}>Checkout acknowledgement</td><td className={cellClass}>Yes, at each purchase</td><td className={cellClass}>“I understand that Gift360 is a distribution partner, that Vouchers are digital, non-cancellable and non-refundable once delivered, and that redemption and service are governed by the issuing Brand’s terms and not the responsibility of One78 SabbPe Technology Solutions India Pvt. Ltd.”</td></tr>
              <tr><td className={cellClass}>4</td><td className={cellClass}>Reward Partner</td><td className={cellClass}>Only if used</td><td className={cellClass}>“I authorise Gift360 to share my identifier with the Reward Partner (for example Flipkart SuperCoin) to check, hold and use my points for this order.”</td></tr>
              <tr><td className={cellClass}>5</td><td className={cellClass}>Marketing</td><td className={cellClass}>No</td><td className={cellClass}>“I agree to receive offers and updates by email, SMS, WhatsApp and push.”</td></tr>
              <tr><td className={cellClass}>6</td><td className={cellClass}>Analytics and advertising SDKs</td><td className={cellClass}>No</td><td className={cellClass}>“I allow optional analytics and personalisation to improve my experience.”</td></tr>
              <tr><td className={cellClass}>7</td><td className={cellClass}>Contacts and photos (app)</td><td className={cellClass}>No</td><td className={cellClass}>Asked in-app at the moment of use, with a reason.</td></tr>
            </tbody>
          </table>
        </div>
        <LegalParagraph>Asked at the moment of use (separate prompts, never pre-ticked): (a) location at checkout, GPS or PIN code, for fraud checks, with the reason shown (Privacy Policy clause 15); (b) biometric login, handled by the device, off unless you turn it on; (c) contacts and camera or photos, only to pick a Recipient or attach a support file. Each prompt and its answer is logged like any other consent.</LegalParagraph>
      </LegalSection>
      <LegalSection title="4. Withdrawing Consent">
        <LegalParagraph>Users may withdraw any consent in Settings → Privacy → Manage consents, by email to privacy@sabbpe.com, or through a registered Consent Manager once such a mechanism is available. We will act on a withdrawal within 7 days and stop processing for that purpose, except as set out in Privacy Policy Clause 9. Withdrawing consent for a service that needs the data may mean we can no longer provide that service. Withdrawal does not affect processing already done.</LegalParagraph>
      </LegalSection>
      <LegalSection title="5. Consent Records">
        <LegalParagraph>We log the consent version, text, timestamp, channel (web, Android, iOS), app version and account identifier for each consent given or withdrawn, and keep the log for 8 years or as law requires.</LegalParagraph>
      </LegalSection>
    </LegalDocument>
  );
}
