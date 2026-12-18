import { LegalDocument, LegalParagraph, LegalSection } from "@/components/LegalDocument";

const tableClass = "w-full border-collapse text-left text-sm text-gray-700";
const cellClass = "border border-gray-300 p-2 align-top";

export default function Privacy() {
  return (
    <LegalDocument title="PART 2 – PRIVACY POLICY" effectiveDate="18 December 2026">
      <LegalSection title="1. Who We Are and Scope">
        <LegalParagraph>1.1 This Privacy Policy explains how One78 SabbPe Technology Solutions India Pvt. Ltd., trading as Gift360, processes personal data through the website and the Android and iOS apps.</LegalParagraph>
        <LegalParagraph>1.2 For the Digital Personal Data Protection Act, 2023 (“DPDP Act”) the Company is the Data Fiduciary and you are the Data Principal. This Policy also serves as the privacy policy required by the IT Act 2000 and the SPDI Rules 2011.</LegalParagraph>
      </LegalSection>
      <LegalSection title="2. Personal Data We Process">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead><tr><th className={cellClass}>Category</th><th className={cellClass}>Examples</th><th className={cellClass}>Source</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>Account and identity</td><td className={cellClass}>Name, mobile number, email, date of birth (if provided), OTP verification status</td><td className={cellClass}>You</td></tr>
              <tr><td className={cellClass}>Recipient details</td><td className={cellClass}>Recipient’s name, mobile, email or WhatsApp number, gift message</td><td className={cellClass}>You (on the Recipient’s behalf)</td></tr>
              <tr><td className={cellClass}>Transaction</td><td className={cellClass}>Order, Voucher brand and value, order ID, payment status and method type, refund records</td><td className={cellClass}>You, Payment Partners</td></tr>
              <tr><td className={cellClass}>Verification</td><td className={cellClass}>ID or KYC documents, only where requested for fraud, compliance or Payment Partner requirements</td><td className={cellClass}>You</td></tr>
              <tr><td className={cellClass}>Reward Partner</td><td className={cellClass}>Identifiers, balance and hold or burn data for points you choose to use</td><td className={cellClass}>You, Reward Partner</td></tr>
              <tr><td className={cellClass}>Device and usage</td><td className={cellClass}>IP address, device model, OS, app version, advertising or device ID, crash logs, screens viewed, approximate location from IP</td><td className={cellClass}>Automatically</td></tr>
              <tr><td className={cellClass}>Communications</td><td className={cellClass}>Support emails, chats, call and WhatsApp records</td><td className={cellClass}>You</td></tr>
            </tbody>
          </table>
        </div>
        <LegalParagraph>We do not store your full card number, CVV, UPI PIN or net-banking password; these are handled by Payment Partners. We do not intentionally collect health data. Biometric login, if you turn it on, is handled by your device: your fingerprint or face data never reaches us, and we store only a device identifier and key. At checkout we may ask for your location (GPS) or PIN code, with your consent, for fraud checks (see clause 15).</LegalParagraph>
        <LegalParagraph>App permissions: notifications (order updates and offers), and, only if you choose, contacts (to pick a Recipient) and camera or photos (support uploads). You can change permissions in your device settings. Core services work without optional permissions.</LegalParagraph>
      </LegalSection>
      <LegalSection title="3. Purposes and Legal Basis">
        <LegalParagraph>We process personal data on your consent, and for legitimate uses permitted by the DPDP Act, for these purposes: (1) creating and securing your account; (2) processing orders and payments and delivering Vouchers to you or your Recipient; (3) fulfilling orders with Distribution Partners and Brands; (4) customer support and grievance handling; (5) service, security and policy communications; (6) fraud detection and prevention, risk management and, where required, identity verification; (7) analytics, product improvement and personalisation; (8) marketing, only where you have separately consented; (9) compliance with law, court orders and regulator or law-enforcement requests; and (10) establishing, exercising and defending legal claims.</LegalParagraph>
      </LegalSection>
      <LegalSection title="4. Recipient Data">
        <LegalParagraph>By giving us a Recipient’s details you confirm you have their consent or are otherwise entitled to share them. We use them only to deliver the Voucher and related notices and to prevent fraud. A Recipient may write to the Grievance Officer to ask for erasure.</LegalParagraph>
        <LegalParagraph>Recipient details and your gift message are stored in encrypted form. The voucher page the Recipient receives shows their contact detail, your sender name and your message, so do not enter anything you do not want shown there. Each gifted Voucher is delivered as its own voucher page, and we record when it was gifted. We do not use Recipient details for marketing. A Recipient may ask us to stop messaging their number or email, and to erase their details; we will do so unless the law, a pending dispute or a fraud investigation requires us to keep them.</LegalParagraph>
      </LegalSection>
      <LegalSection title="5. Sharing and Disclosure">
        <LegalParagraph>We do not sell personal data. We share it with: Distribution Partners and Brands (including QwikGift and ValueDesign); Payment Partners and banks; Reward Partners (only if you choose to use their points); service providers acting for us (cloud hosting, SMS, WhatsApp and email delivery, analytics, crash reporting, customer support, security); group companies and affiliates; regulators, courts, law-enforcement and other authorities where law requires or to prevent fraud and protect rights; and any successor in a merger, acquisition or restructuring. Processors act under written contracts requiring reasonable security and confidentiality. Independent third parties are governed by their own privacy policies.</LegalParagraph>
      </LegalSection>
      <LegalSection title="6. Storage, Transfer and Retention">
        <LegalParagraph>6.1 Data is stored on secured cloud infrastructure in India. We do not transfer personal data outside India; if that changes, transfers will follow the DPDP Act and Government notifications.</LegalParagraph>
        <LegalParagraph>6.2 We keep personal data only as long as needed for the purposes above or as law requires: transaction, tax and accounting records for 8 years; traffic and processing logs for at least one year; fraud, dispute and block records for as long as necessary for investigation, claims and law; support records for 3 years. After that we erase or anonymise the data.</LegalParagraph>
      </LegalSection>
      <LegalSection title="7. Security and Breach">
        <LegalParagraph>We apply reasonable security safeguards, including encryption in transit; encryption at rest of Voucher PINs and of Recipient contact details and messages; OTP-based login; server-side checking of payment amounts against the gateway; logging and monitoring for unusual activity, with automatic suspension of an account when a payment is found to have been tampered with; and contractual security and confidentiality terms with service providers. No system is fully secure. In a personal data breach, we will notify the Data Protection Board of India and each affected Data Principal in the form and time required by law. You must keep your OTPs, devices and Voucher codes confidential.</LegalParagraph>
      </LegalSection>
      <LegalSection title="8. Your Rights as a Data Principal">
        <LegalParagraph>Subject to law, you may: (1) obtain a summary of your personal data processed, the processing activities, and the identities of those we share it with; (2) correct, complete and update your data; (3) request erasure, subject to Clause 9; (4) withdraw consent (Part 3); (5) seek grievance redressal; and (6) nominate another individual to exercise your rights if you die or become incapable. Make requests from your registered mobile or email through the app (Settings → Privacy), or to privacy@sabbpe.com. We may verify your identity first. You must give accurate information and not file false or frivolous complaints; breach of this duty may attract penalty under the DPDP Act.</LegalParagraph>
      </LegalSection>
      <LegalSection title="9. Limits on Erasure and Consent Withdrawal">
        <LegalParagraph>Erasure and withdrawal do not apply to, and do not reverse: Vouchers already purchased or delivered; data we must or may retain for law, tax, audit, regulatory, Payment Partner or card-scheme requirements; data needed to detect, investigate or prosecute fraud, abuse or non-legitimate transactions, including the identity and transaction records of blocked accounts (Terms Clause 12); and data needed for legal claims or a pending dispute, refund or chargeback.</LegalParagraph>
      </LegalSection>
      <LegalSection title="10. Cookies, SDKs and Tracking">
        <LegalParagraph>We use essential cookies and SDKs (login, security, load balancing), functional ones (preferences) and analytics or crash-reporting ones. Advertising or marketing trackers are used only with your consent. You can control cookies in your browser and the advertising identifier in your device settings. Disabling essential cookies may affect the Platform. We do not respond to “Do Not Track” signals.</LegalParagraph>
      </LegalSection>
      <LegalSection title="11. Children">
        <LegalParagraph>The Platform is for users aged 18 and above. We do not knowingly process the personal data of a child, and we do not track, monitor behaviour of, or target advertising at children. If we learn that a child’s data has been given to us without verifiable consent of the parent or lawful guardian, we will delete it and may close the account.</LegalParagraph>
      </LegalSection>
      <LegalSection title="12. Marketing Communications">
        <LegalParagraph>Promotional emails, SMS, WhatsApp and push messages are sent only with your consent. Unsubscribe through the link, by replying STOP, or in Settings. Transactional and security messages continue.</LegalParagraph>
      </LegalSection>
      <LegalSection title="13. Changes to this Policy">
        <LegalParagraph>We may update this Policy for changes in law or services. We will post the update with a new effective date and notify material changes in-app or by email. Where law requires fresh consent, we will ask for it.</LegalParagraph>
      </LegalSection>
      <LegalSection title="14. Grievance Officer and Complaints">
        <LegalParagraph>Grievance Officer / Data Protection Contact: Suresh S, CFO, One78 SabbPe Technology Solutions India Pvt. Ltd., HSR Layout, Sec6, Bengaluru – 560102, Karnataka; privacy email privacy@sabbpe.com. We acknowledge within 48 hours and resolve within 30 days, and in any case within the period prescribed by law. If unsatisfied, you may approach the Data Protection Board of India after exhausting this grievance process.</LegalParagraph>
      </LegalSection>
      <LegalSection title="15. Location at Checkout">
        <LegalParagraph>For certain payments, for example a new card on a high-value order, we may ask you to confirm your location with GPS or, instead, with your PIN code. We ask for your permission first and record when you give it. We use the location only for fraud checks. We do not write exact coordinates to our logs or send them to the payment gateway. We delete exact coordinates after 90 days and keep the PIN code, city and state for disputes. If you decline, you may be asked to use another payment method or to complete extra verification.</LegalParagraph>
      </LegalSection>
      <LegalSection title="16. Fraud Prevention and Law-Enforcement Requests">
        <LegalParagraph>16.1 Gift vouchers can be misused, for example when a stolen card is used to buy them. To protect customers, card holders and partners, we use order, payment, device and gifting data to detect and prevent fraud.</LegalParagraph>
        <LegalParagraph>16.2 We may hold or cancel an order, suspend or restrict an account, ask you to verify, ask a Distribution Partner or Brand to block or cancel a Voucher, and preserve records while we investigate (see Terms clause 12). Where a payment is found to have been tampered with, for example when the amount paid does not match the order, the account is suspended automatically.</LegalParagraph>
        <LegalParagraph>16.3 We share data for this purpose with Payment Partners, banks and card networks (for chargebacks and card-misuse reports), and with Distribution Partners and Brands (to block or cancel Vouchers).</LegalParagraph>
        <LegalParagraph>16.4 We give personal data to courts, police and other authorities only where a legal obligation or a valid request under applicable law requires it, such as a notice under section 94 of the Bharatiya Nagarik Suraksha Sanhita, 2023, or a court order. We check that the request is genuine, comes from a competent authority and is limited to what the law allows, and we give only the data needed to answer it. A response may include order and payment details, Voucher delivery and gifting records, the Buyer’s account details, the Recipient’s contact detail, and the IP addresses and times of the requests.</LegalParagraph>
        <LegalParagraph>16.5 If a card holder reports that a card was used without consent, we cooperate with the investigating authority to identify the Vouchers, block those that are unredeemed, and ask for a refund through the original payment route, subject to our partners’ policies and the payment network’s rules. We may ask the authority for the card holder’s declaration and statement before we act.</LegalParagraph>
      </LegalSection>
      <LegalSection title="17. Personal Data Breach Notification">
        <LegalParagraph>17.1 If personal data is accessed, disclosed, altered, lost or destroyed in a way that puts it at risk, we follow the response framework below.</LegalParagraph>
        <LegalParagraph>17.2 We notify the Data Protection Board of India and CERT-In where the law requires, and we notify affected individuals where the breach is likely to cause them harm. The notice says what data and how many people are affected, when it happened, the likely effect, what we have done, what you should do, and whom to contact.</LegalParagraph>
        <LegalParagraph>17.3 We classify a breach as minor (no sensitive data, little or no risk), moderate (identity or contact data, limited exposure) or critical (financial or other sensitive data, or many people, with a real chance of serious harm). We notify authorities of moderate and critical breaches.</LegalParagraph>
        <LegalParagraph>17.4 If you notice a suspicious login, a phishing message that uses our name, or a transaction you do not recognise, write to privacy@sabbpe.com at once.</LegalParagraph>
        <LegalParagraph>The targets below are internal and are counted from when we become aware of the incident. Legal deadlines for reporting to CERT-In and the Data Protection Board always prevail.</LegalParagraph>
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead><tr><th className={cellClass}>Stage</th><th className={cellClass}>Action</th><th className={cellClass}>Target</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>1. Detect and contain</td><td className={cellClass}>Confirm the incident and isolate affected systems and accounts.</td><td className={cellClass}>Within 6 hours</td></tr>
              <tr><td className={cellClass}>2. Assess</td><td className={cellClass}>Establish what data, how many people, how sensitive and what harm is likely.</td><td className={cellClass}>Within 12 hours</td></tr>
              <tr><td className={cellClass}>3. Escalate</td><td className={cellClass}>Inform the Information Security Owner, the Grievance Officer and senior management.</td><td className={cellClass}>Within 12 hours</td></tr>
              <tr><td className={cellClass}>4. Report to authorities</td><td className={cellClass}>Report to CERT-In and the Data Protection Board as the law requires.</td><td className={cellClass}>Within the legal deadline; CERT-In within 6 hours of noticing the incident</td></tr>
              <tr><td className={cellClass}>5. Notify individuals</td><td className={cellClass}>Tell affected people what happened, the risk and what to do.</td><td className={cellClass}>Within 48 hours where the risk of harm is high</td></tr>
              <tr><td className={cellClass}>6. Remediate</td><td className={cellClass}>Fix the cause, reset credentials and block further access.</td><td className={cellClass}>Started at once, complete within 72 hours</td></tr>
              <tr><td className={cellClass}>7. Record</td><td className={cellClass}>Keep the incident record, evidence, logs and actions taken.</td><td className={cellClass}>Within 7 days</td></tr>
              <tr><td className={cellClass}>8. Review</td><td className={cellClass}>Root-cause analysis, policy and training changes, and a final report.</td><td className={cellClass}>Within 15 days</td></tr>
            </tbody>
          </table>
        </div>
      </LegalSection>
    </LegalDocument>
  );
}
