import { LegalDocument, LegalParagraph, LegalSection } from "@/components/LegalDocument";

const tableClass = "w-full border-collapse text-left text-sm text-gray-700";
const cellClass = "border border-gray-300 p-2 align-top";

export default function Privacy() {
  return (
    <LegalDocument title="Privacy Policy" effectiveDate="18 December 2026">
      <LegalSection title="1. Who We Are and Scope">
        <LegalParagraph>This Privacy Policy explains how One78 SabbPe Technology Solutions India Pvt. Ltd., trading as Gift360, processes personal data through the website and Android and iOS apps. For the Digital Personal Data Protection Act, 2023 (“DPDP Act”), the Company is the Data Fiduciary and you are the Data Principal. This Policy also serves as the privacy policy required by the Information Technology Act, 2000 and SPDI Rules, 2011.</LegalParagraph>
      </LegalSection>
      <LegalSection title="2. Personal Data We Process">
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead><tr><th className={cellClass}>Category</th><th className={cellClass}>Examples</th><th className={cellClass}>Source</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>Account and identity</td><td className={cellClass}>Name, mobile number, email, date of birth (if provided), OTP verification status</td><td className={cellClass}>You</td></tr>
              <tr><td className={cellClass}>Recipient details</td><td className={cellClass}>Recipient’s name, mobile, email or WhatsApp number, gift message</td><td className={cellClass}>You, on the Recipient’s behalf</td></tr>
              <tr><td className={cellClass}>Transaction</td><td className={cellClass}>Order, Voucher brand and value, order ID, payment status and method type, refund records</td><td className={cellClass}>You, Payment Partners</td></tr>
              <tr><td className={cellClass}>Verification</td><td className={cellClass}>ID or KYC documents, only where requested for fraud, compliance, or Payment Partner requirements</td><td className={cellClass}>You</td></tr>
              <tr><td className={cellClass}>Reward Partner</td><td className={cellClass}>Identifiers, balance, and hold or burn data for points you choose to use</td><td className={cellClass}>You, Reward Partner</td></tr>
              <tr><td className={cellClass}>Device and usage</td><td className={cellClass}>IP address, device model, OS, app version, advertising or device ID, crash logs, screens viewed, approximate location from IP</td><td className={cellClass}>Automatically</td></tr>
              <tr><td className={cellClass}>Communications</td><td className={cellClass}>Support emails, chats, call, and WhatsApp records</td><td className={cellClass}>You</td></tr>
            </tbody>
          </table>
        </div>
        <LegalParagraph>We do not store your full card number, CVV, UPI PIN, or net-banking password; Payment Partners handle these. We do not intentionally collect health data. Biometric login, if enabled, is handled by your device: your fingerprint or face data never reaches us, and we store only a device identifier and key. At checkout we may ask for your location (GPS) or PIN code, with your consent, for fraud checks (see clause 15). App permissions include notifications for order updates and offers, and, only if you choose, contacts to pick a Recipient and camera or photos for support uploads. You can change permissions in device settings; core services work without optional permissions.</LegalParagraph>
      </LegalSection>
      <LegalSection title="3. Purposes and Legal Basis">
        <LegalParagraph>We process personal data on your consent and for legitimate uses permitted by the DPDP Act, to: create and secure your account; process orders and payments and deliver Vouchers to you or your Recipient; fulfil orders with Distribution Partners and Brands; provide customer support and grievance handling; send service, security, and policy communications; detect and prevent fraud, manage risk, and verify identity where required; perform analytics, improve products, and personalise; send marketing only where you have separately consented; comply with law, court orders, and regulator or law-enforcement requests; and establish, exercise, and defend legal claims.</LegalParagraph>
      </LegalSection>
      <LegalSection title="4. Recipient Data">
        <LegalParagraph>By giving us a Recipient’s details, you confirm you have their consent or are otherwise entitled to share them. We use them only to deliver the Voucher and related notices and to prevent fraud. A Recipient may write to the Grievance Officer to ask for erasure. Recipient details and gift messages are stored in encrypted form. The Voucher page shows the Recipient’s contact detail, your sender name, and your message; do not enter anything you do not want shown there. Each gifted Voucher is delivered as its own Voucher page, and we record when it was gifted. We do not use Recipient details for marketing. A Recipient may ask us to stop messaging their number or email and erase their details; we will do so unless law, a pending dispute, or a fraud investigation requires retention.</LegalParagraph>
      </LegalSection>
      <LegalSection title="5. Sharing and Disclosure">
        <LegalParagraph>We do not sell personal data. We share it with Distribution Partners and Brands (including QwikGift and ValueDesign); Payment Partners and banks; Reward Partners if you choose to use their points; service providers acting for us (cloud hosting, SMS, WhatsApp and email delivery, analytics, crash reporting, customer support, and security); group companies and affiliates; regulators, courts, law-enforcement, and other authorities where law requires or to prevent fraud and protect rights; and a successor in a merger, acquisition, or restructuring. Processors act under written contracts requiring reasonable security and confidentiality. Independent third parties are governed by their own privacy policies.</LegalParagraph>
      </LegalSection>
      <LegalSection title="6. Storage, Transfer and Retention">
        <LegalParagraph><strong>6.1</strong> Data is stored on secured cloud infrastructure in India. We do not transfer personal data outside India; if that changes, transfers will follow the DPDP Act and Government notifications.</LegalParagraph>
        <LegalParagraph><strong>6.2</strong> We keep personal data only as long as needed for the purposes above or as law requires: transaction, tax, and accounting records for 8 years; traffic and processing logs for at least one year; fraud, dispute, and block records as long as necessary for investigation, claims, and law; and support records for 3 years. After that, we erase or anonymise the data.</LegalParagraph>
      </LegalSection>
      <LegalSection title="7. Security and Breach">
        <LegalParagraph>We apply reasonable security safeguards, including encryption in transit; encryption at rest of Voucher PINs and Recipient contact details and messages; OTP-based login; server-side checking of payment amounts against the gateway; logging and monitoring for unusual activity, with automatic account suspension when a payment is found to have been tampered with; and contractual security and confidentiality terms with service providers. No system is fully secure. In a personal data breach, we will notify the Data Protection Board of India and each affected Data Principal in the form and time required by law. Keep your OTPs, devices, and Voucher codes confidential.</LegalParagraph>
      </LegalSection>
      <LegalSection title="8. Your Rights as a Data Principal">
        <LegalParagraph>Subject to law, you may obtain a summary of your personal data processed, the processing activities, and the identities of those we share it with; correct, complete, and update your data; request erasure subject to clause 9; withdraw consent (see the Consent Framework below); seek grievance redressal; and nominate another individual to exercise your rights if you die or become incapable. Make requests from your registered mobile or email through the app (Settings → Privacy), or to privacy@sabbpe.com. We may verify your identity first. You must give accurate information and not file false or frivolous complaints; breach may attract penalty under the DPDP Act.</LegalParagraph>
      </LegalSection>
      <LegalSection title="9. Limits on Erasure and Consent Withdrawal">
        <LegalParagraph>Erasure and withdrawal do not apply to, or reverse, Vouchers already purchased or delivered; data we must or may retain for law, tax, audit, regulatory, Payment Partner, or card-scheme requirements; data needed to detect, investigate, or prosecute fraud, abuse, or non-legitimate transactions, including identity and transaction records of blocked accounts (Terms clause 12.3); or data needed for legal claims or a pending dispute, refund, or chargeback.</LegalParagraph>
      </LegalSection>
      <LegalSection title="10. Cookies, SDKs and Tracking">
        <LegalParagraph>We use essential cookies and SDKs for login, security, and load balancing; functional ones for preferences; and analytics or crash-reporting ones. Advertising or marketing trackers are used only with your consent. You can control cookies in your browser and the advertising identifier in your device settings. Disabling essential cookies may affect the Platform. We do not respond to “Do Not Track” signals.</LegalParagraph>
      </LegalSection>
      <LegalSection title="11. Children">
        <LegalParagraph>The Platform is for users aged 18 and above. We do not knowingly process a child’s personal data and do not track, monitor behaviour of, or target advertising at children. If we learn that a child’s data was provided without verifiable consent of a parent or lawful guardian, we will delete it and may close the account.</LegalParagraph>
      </LegalSection>
      <LegalSection title="12. Marketing Communications">
        <LegalParagraph>Promotional email, SMS, WhatsApp, and push messages are sent only with your consent. Unsubscribe through the link, by replying STOP, or in Settings. Transactional and security messages continue.</LegalParagraph>
      </LegalSection>
      <LegalSection title="13. Changes to this Policy">
        <LegalParagraph>We may update this Policy for changes in law or services. We will post the update with a new effective date and notify material changes in-app or by email. Where law requires fresh consent, we will ask for it.</LegalParagraph>
      </LegalSection>
      <LegalSection title="14. Grievance Officer and Complaints">
        <LegalParagraph>Grievance Officer / Data Protection Contact: Suresh S, CFO, One78 SabbPe Technology Solutions India Pvt. Ltd., HSR Layout, Sec 6, Bengaluru 560102, Karnataka; privacy@sabbpe.com. We acknowledge within 48 hours and resolve within 30 days, and in any case within the period prescribed by law. If unsatisfied, you may approach the Data Protection Board of India after exhausting this grievance process.</LegalParagraph>
      </LegalSection>
      <LegalSection title="15. Location at Checkout">
        <LegalParagraph>For certain payments, such as a new card on a high-value order, we may ask you to confirm your location with GPS or, instead, with your PIN code. We ask permission first and record when you give it. We use location only for fraud checks. We do not write exact coordinates to our logs or send them to the payment gateway. We delete exact coordinates after 90 days and keep the PIN code, city, and state for disputes. If you decline, you may be asked to use another payment method or complete extra verification.</LegalParagraph>
      </LegalSection>
      <LegalSection title="16. Fraud Prevention and Law-Enforcement Requests">
        <LegalParagraph>Gift Vouchers can be misused, for example when bought with a stolen card. To protect customers, card holders, and partners, we use order, payment, device, and gifting data to detect and prevent fraud. We may hold or cancel an order, suspend or restrict an account, ask you to verify, ask a Distribution Partner or Brand to block or cancel a Voucher, and preserve records while investigating (see Terms clause 12). If a payment is found to have been tampered with, such as when the amount paid does not match the order, the account is suspended automatically. We share data for this purpose with Payment Partners, banks, and card networks for chargebacks and card-misuse reports, and with Distribution Partners and Brands to block or cancel Vouchers. We give personal data to courts, police, and other authorities only where a legal obligation or valid request under applicable law requires it, such as a notice under section 94 of the Bharatiya Nagarik Suraksha Sanhita, 2023, or a court order. We check the request is genuine, from a competent authority, and limited to what law allows, and provide only the data needed. A response may include order and payment details, Voucher delivery and gifting records, Buyer account details, Recipient contact details, and IP addresses and request times. If a card holder reports unauthorised card use, we cooperate with the investigating authority to identify Vouchers, block unredeemed Vouchers, and ask for a refund through the original payment route, subject to partner policies and payment-network rules. We may ask the authority for the card holder’s declaration and statement before acting.</LegalParagraph>
      </LegalSection>
      <LegalSection title="17. Personal Data Breach Notification">
        <LegalParagraph>If personal data is accessed, disclosed, altered, lost, or destroyed in a way that puts it at risk, we follow this response framework. We notify the Data Protection Board of India and CERT-In where law requires, and notify affected individuals where the breach is likely to cause harm. The notice states what data and how many people are affected, when it happened, the likely effect, what we have done, what you should do, and whom to contact. We classify a breach as minor (no sensitive data, little or no risk), moderate (identity or contact data, limited exposure), or critical (financial or other sensitive data, or many people, with a real chance of serious harm). We notify authorities of moderate and critical breaches. If you notice a suspicious login, phishing message using our name, or a transaction you do not recognise, write to privacy@sabbpe.com at once. Internal targets are counted from when we become aware of the incident; legal reporting deadlines always prevail.</LegalParagraph>
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead><tr><th className={cellClass}>Stage</th><th className={cellClass}>Action</th><th className={cellClass}>Target</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>Detect and contain</td><td className={cellClass}>Confirm the incident and isolate affected systems and accounts.</td><td className={cellClass}>Within 6 hours</td></tr>
              <tr><td className={cellClass}>Assess</td><td className={cellClass}>Establish what data, how many people, how sensitive, and what harm is likely.</td><td className={cellClass}>Within 12 hours</td></tr>
              <tr><td className={cellClass}>Escalate</td><td className={cellClass}>Inform the Information Security Owner, Grievance Officer, and senior management.</td><td className={cellClass}>Within 12 hours</td></tr>
              <tr><td className={cellClass}>Report to authorities</td><td className={cellClass}>Report to CERT-In and the Data Protection Board as law requires.</td><td className={cellClass}>Within legal deadlines; CERT-In within 6 hours of noticing the incident</td></tr>
              <tr><td className={cellClass}>Notify individuals</td><td className={cellClass}>Tell affected people what happened, the risk, and what to do.</td><td className={cellClass}>Within 48 hours where risk of harm is high</td></tr>
              <tr><td className={cellClass}>Remediate</td><td className={cellClass}>Fix the cause, reset credentials, and block further access.</td><td className={cellClass}>Started at once; complete within 72 hours</td></tr>
              <tr><td className={cellClass}>Record</td><td className={cellClass}>Keep the incident record, evidence, logs, and actions taken.</td><td className={cellClass}>Within 7 days</td></tr>
              <tr><td className={cellClass}>Review</td><td className={cellClass}>Root-cause analysis, policy and training changes, and a final report.</td><td className={cellClass}>Within 15 days</td></tr>
            </tbody>
          </table>
        </div>
      </LegalSection>

      <LegalSection title="Consent Framework">
        <h3 className="text-xl font-semibold">Principles</h3>
        <LegalParagraph>Consent is free, specific, informed, unconditional, and unambiguous, given by a clear affirmative action, and limited to personal data necessary for the stated purpose. Each purpose has its own consent. Withdrawal is as easy as giving consent. Consent records are kept as evidence.</LegalParagraph>
        <h3 className="text-xl font-semibold">Consent Notice</h3>
        <LegalParagraph><strong>Your data, your choice.</strong> One78 SabbPe Technology Solutions India Pvt. Ltd. (Gift360) will process your name, mobile number, email, order, and device details to create your account, process payments, deliver Vouchers, prevent fraud, and meet legal requirements. We share it with Distribution Partners, Payment Partners, and service providers only as needed. You can access, correct, erase your data, or withdraw consent at Settings → Privacy or privacy@sabbpe.com. Complaints: Suresh S, CFO, privacy@sabbpe.com; Data Protection Board of India. Read the full Privacy Policy and Terms at www.gift360.io.</LegalParagraph>
        <h3 className="text-xl font-semibold">Consent Items</h3>
        <p className="text-gray-700">Separate, unticked boxes are used where consent is requested.</p>
        <div className="overflow-x-auto">
          <table className={tableClass}>
            <thead><tr><th className={cellClass}>Consent</th><th className={cellClass}>When</th><th className={cellClass}>Wording</th></tr></thead>
            <tbody>
              <tr><td className={cellClass}>Terms and Privacy</td><td className={cellClass}>Required to create an account</td><td className={cellClass}>“I have read and agree to the Terms of Use and Privacy Policy of Gift360 and consent to processing of my personal data for account creation, orders, payments, delivery of Vouchers, fraud prevention, and legal compliance.”</td></tr>
              <tr><td className={cellClass}>Recipient data</td><td className={cellClass}>Required only when gifting</td><td className={cellClass}>“I confirm I have the Recipient’s consent to share their contact details with Gift360 solely to deliver this Voucher.”</td></tr>
              <tr><td className={cellClass}>Checkout acknowledgement</td><td className={cellClass}>Required at each purchase</td><td className={cellClass}>“I understand that Gift360 is a distribution partner, that Vouchers are digital, non-cancellable and non-refundable once delivered, and that redemption and service are governed by the issuing Brand’s terms and not the responsibility of One78 SabbPe Technology Solutions India Pvt. Ltd.”</td></tr>
              <tr><td className={cellClass}>Reward Partner</td><td className={cellClass}>Only if used</td><td className={cellClass}>“I authorise Gift360 to share my identifier with the Reward Partner (for example Flipkart SuperCoin) to check, hold, and use my points for this order.”</td></tr>
              <tr><td className={cellClass}>Marketing</td><td className={cellClass}>Optional</td><td className={cellClass}>“I agree to receive offers and updates by email, SMS, WhatsApp, and push.”</td></tr>
              <tr><td className={cellClass}>Analytics and advertising SDKs</td><td className={cellClass}>Optional</td><td className={cellClass}>“I allow optional analytics and personalisation to improve my experience.”</td></tr>
              <tr><td className={cellClass}>Contacts and photos (app)</td><td className={cellClass}>Optional, asked at moment of use with a reason</td><td className={cellClass}>Asked in-app when needed.</td></tr>
            </tbody>
          </table>
        </div>
        <LegalParagraph>At the moment of use, separate prompts (never pre-ticked) are used for: location at checkout (GPS or PIN code) for fraud checks, with the reason shown (clause 15); biometric login, handled by the device and off unless you turn it on; and contacts and camera or photos only to pick a Recipient or attach a support file. Each prompt and its answer is logged like any other consent.</LegalParagraph>
        <h3 className="text-xl font-semibold">Withdrawing Consent</h3>
        <LegalParagraph>Users may withdraw any consent in Settings → Privacy → Manage consents, by email to privacy@sabbpe.com, or through a registered Consent Manager once available. We will act within 7 days and stop processing for that purpose, except as set out in clause 9. Withdrawing consent for a service that needs the data may mean we can no longer provide that service. Withdrawal does not affect processing already done.</LegalParagraph>
        <h3 className="text-xl font-semibold">Consent Records</h3>
        <LegalParagraph>We log the consent version, text, timestamp, channel (web, Android, iOS), app version, and account identifier for each consent given or withdrawn, and keep the log for 8 years or as law requires.</LegalParagraph>
      </LegalSection>
    </LegalDocument>
  );
}
