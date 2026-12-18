import { LegalDocument, LegalList, LegalParagraph, LegalSection } from "@/components/LegalDocument";

const cellClass = "border border-gray-300 p-2 align-top text-gray-700";

export default function DeleteAccount() {
  return (
    <LegalDocument title="PART 4 – ACCOUNT DELETION POLICY">
      <LegalSection title="1. How to Request Deletion">
        <LegalList>
          <li>In the app (Android and iOS): Settings → Account → Delete Account.</li>
          <li>On the website: Account → Settings → Delete Account, or the public deletion page at www.gift360.io/delete-account (required for the Google Play Data Safety form, usable without logging in).</li>
          <li>By email: privacy@sabbpe.com from the registered email or mobile, with the subject “Delete my Gift360 account”.</li>
        </LegalList>
        <LegalParagraph>We verify identity by OTP to the registered mobile or email before acting.</LegalParagraph>
      </LegalSection>
      <LegalSection title="2. Before You Delete">
        <LegalParagraph>Deletion is permanent and cannot be undone. You will lose order history, access to re-send Vouchers, saved Recipients and any unused offers or cashback. Delete only after you have used or saved every Voucher you want to keep. Deletion does not cancel, refund or reverse any Voucher already purchased or delivered, whether used or unused.</LegalParagraph>
      </LegalSection>
      <LegalSection title="3. Process and Timelines">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead><tr><th className={cellClass}>Step</th><th className={cellClass}>What happens</th><th className={cellClass}>Timeline</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>1. Request</td><td className={cellClass}>You submit and verify by OTP</td><td className={cellClass}>Immediate</td></tr>
              <tr><td className={cellClass}>2. Review</td><td className={cellClass}>We check for pending orders, refunds, disputes, chargebacks, blocks, investigations and legal holds</td><td className={cellClass}>Within 7 days</td></tr>
              <tr><td className={cellClass}>3. Cooling-off</td><td className={cellClass}>Account is deactivated; you may cancel the request by logging in</td><td className={cellClass}>7 days</td></tr>
              <tr><td className={cellClass}>4. Deletion</td><td className={cellClass}>Personal data is erased or irreversibly anonymised from live systems</td><td className={cellClass}>Within 30 days of confirmation</td></tr>
              <tr><td className={cellClass}>5. Backups</td><td className={cellClass}>Residual copies expire in the normal backup cycle</td><td className={cellClass}>Up to 90 days</td></tr>
              <tr><td className={cellClass}>6. Confirmation</td><td className={cellClass}>Confirmation sent to the registered contact</td><td className={cellClass}>On completion</td></tr>
            </tbody>
          </table>
        </div>
        <LegalParagraph>Under the DPDP Act, we will also ask our processors to erase data they hold for us, except where retention is required by law.</LegalParagraph>
      </LegalSection>
      <LegalSection title="4. What We Keep After Deletion">
        <LegalParagraph>We retain only what the law permits or requires, for the periods in Privacy Policy Clause 6.2, and use it only for these purposes: transaction, tax, GST, audit and accounting records; payment, refund and chargeback records required by Payment Partners and card schemes; traffic and processing logs for at least one year; records of blocked accounts and non-legitimate transactions, including identity and transaction details (Terms Clause 12.3); and data needed for pending or anticipated legal claims, regulatory requests or law-enforcement requests. Retained data is access-restricted and is erased or anonymised at the end of its period.</LegalParagraph>
      </LegalSection>
      <LegalSection title="5. When Deletion Can Be Refused or Deferred">
        <LegalParagraph>We may refuse or defer deletion where: an order, refund, payment dispute or chargeback is pending; the account is blocked, suspended or under investigation; a regulator, court or law-enforcement agency has directed retention; or the request cannot be verified. We will tell you the reason and the earliest date we can proceed, unless law prevents disclosure.</LegalParagraph>
      </LegalSection>
      <LegalSection title="6. Deletion by the Company">
        <LegalParagraph>We may delete or deactivate accounts that are inactive for 36 months after 48-hour notice by email, SMS or in-app message, except where Clause 5 applies. An account that still holds an unexpired Voucher is not deleted under this clause.</LegalParagraph>
      </LegalSection>
      <LegalSection title="7. Recipients and Non-Users">
        <LegalParagraph>A Recipient who is not a registered user may request erasure of their contact details by writing to privacy@sabbpe.com with the order reference. We will erase them subject to Clause 4.</LegalParagraph>
      </LegalSection>
    </LegalDocument>
  );
}
