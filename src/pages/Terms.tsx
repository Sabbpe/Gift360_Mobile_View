import { LegalDocument, LegalList, LegalParagraph, LegalSection } from "@/components/LegalDocument";

export default function Terms() {
  return (
    <LegalDocument title="Terms of Use" effectiveDate="18 December 2026">
      <LegalSection title="1. Parties and Acceptance">
        <LegalParagraph>These Terms of Use (“Terms”) apply to www.gift360.io, the Gift360 Android and iOS mobile applications, and related services (together, the “Platform”). The Platform is owned and operated by One78 SabbPe Technology Solutions India Pvt. Ltd., registered office HSR Layout, Sec 6, Bengaluru, Karnataka, PIN 560102, India, trading as Gift360 (the “Company”, “we”, “us”). By registering, downloading, accessing, or transacting, you (“User”, “you”) accept these Terms, the Privacy Policy, and the Account Deletion Policy. If you do not accept, do not use the Platform. This is an electronic record under the Information Technology Act, 2000, and needs no signature.</LegalParagraph>
      </LegalSection>
      <LegalSection title="2. Definitions">
        <LegalList>
          <li><strong>Voucher:</strong> a digital gift card, e-voucher, coupon, or reward instrument issued by a Brand and sold through the Platform.</li>
          <li><strong>Brand:</strong> the third-party issuer that honours and redeems a Voucher.</li>
          <li><strong>Distribution Partners:</strong> QwikGift, ValueDesign, and any other partner from whom the Company sources Vouchers.</li>
          <li><strong>Reward Partner:</strong> a third-party loyalty programme whose points or coins may be used on the Platform (for example, Flipkart SuperCoin), where available.</li>
          <li><strong>Payment Partner:</strong> any RBI-authorised payment aggregator, gateway, bank, UPI, or wallet provider used to process payments.</li>
          <li><strong>Third-Party Recipient:</strong> any person, company, or entity to whom a Voucher is sent, gifted, or assigned.</li>
        </LegalList>
      </LegalSection>
      <LegalSection title="3. Role of the Company">
        <LegalParagraph>Gift360 is a distribution and facilitation platform and an authorised distribution partner of QwikGift, ValueDesign, and other voucher partners it engages. The Company is not the issuer, manufacturer, seller of underlying goods or services, or redeeming entity for any Voucher. The contract for goods or services obtained on redemption is solely between the Voucher holder and the Brand. Vouchers are closed instruments redeemable only with the issuing Brand; the Company does not issue any prepaid payment instrument or wallet requiring authorisation under the Payment and Settlement Systems Act, 2007. The Company’s obligation is limited to listing Vouchers, collecting payment through Payment Partners, placing the order with the Distribution Partner, and digitally delivering the Voucher code or link.</LegalParagraph>
      </LegalSection>
      <LegalSection title="4. Eligibility and Account">
        <LegalParagraph>You must be 18 or older and competent to contract under the Indian Contract Act, 1872. Persons under 18 may not hold an account. The Company may ask for proof of age and close an account it believes belongs to a minor. You must provide true, current, and complete information and are responsible for activity under your account, device, and OTPs. Notify us immediately of unauthorised use. We may refuse registration, restrict features, or suspend or terminate your account for suspected fraud, breach, legal or regulatory requirements, or risk to the Platform or other users.</LegalParagraph>
      </LegalSection>
      <LegalSection title="5. Orders, Pricing and Payment">
        <LegalParagraph><strong>5.1</strong> Prices, discounts, cashback, face values, availability, and Brand terms are those displayed at payment and may change at any time without notice. Discounts and cashback are supplied by Brands or Distribution Partners and may be withdrawn.</LegalParagraph>
        <LegalParagraph><strong>5.2</strong> Payment is in Indian Rupees through Payment Partners. The Company does not store your full card number, CVV, UPI PIN, or net-banking credentials. Payment is subject to your bank’s and Payment Partner’s terms.</LegalParagraph>
        <LegalParagraph><strong>5.3</strong> An order is confirmed only when payment is received and the Voucher is generated. If you are debited but no Voucher is generated, we will deliver the Voucher or refund the amount to the original source, subject to Payment Partner timelines. We are not liable for bank or Payment Partner delays.</LegalParagraph>
        <LegalParagraph><strong>5.4</strong> We may cancel or refuse an order for suspected fraud, pricing or listing error, stock unavailability, Distribution Partner failure, or legal reasons, and will refund amounts paid for an undelivered Voucher.</LegalParagraph>
        <LegalParagraph><strong>5.5</strong> Applicable taxes are included or shown as required by law. You are solely responsible for your own tax treatment of any Voucher.</LegalParagraph>
      </LegalSection>
      <LegalSection title="6. Reward Partner Points">
        <LegalParagraph>Reward Partner points or coins belong to that Reward Partner and are governed by its terms. The Company only facilitates their use through the Reward Partner’s systems. Availability, earn and burn limits, brand exclusions, and conversion values may change or be withdrawn. The Company is not responsible for expiry, forfeiture, non-credit, or reversal of points or coins, which are decided by the Reward Partner.</LegalParagraph>
      </LegalSection>
      <LegalSection title="7. Delivery">
        <LegalParagraph>Vouchers are delivered digitally by email, SMS, WhatsApp, or in-app to the details provided. Delays may occur due to networks, partners, or Brands. You are solely responsible for correct delivery details. On delivery to those details, the Voucher is deemed delivered and the Company has no liability for misdirection, compromise of your email, phone, or WhatsApp, or sharing, forwarding, or misuse of the Voucher.</LegalParagraph>
      </LegalSection>
      <LegalSection title="8. Gifting and Third-Party Recipients">
        <LegalParagraph><strong>8.1</strong> You confirm you have the Recipient’s consent for us to use their contact details solely to deliver the Voucher, and you will not send unlawful, abusive, or infringing messages.</LegalParagraph>
        <LegalParagraph><strong>8.2</strong> A delivered Voucher cannot be recalled, cancelled, or refunded.</LegalParagraph>
        <LegalParagraph><strong>8.3</strong> Where a Voucher is bought and gifted to a Third-Party Recipient, the Company has no responsibility or liability for the Recipient’s acceptance, use, non-use, redemption, or expiry; any arrangement, reimbursement, or dispute between you and the Recipient; the Recipient’s eligibility, identity, or conduct; the tax, accounting, or regulatory treatment in anyone’s hands (including GST, TDS, and perquisite tax); or use of the Voucher by anyone other than the intended Recipient. The Company’s obligation ends on delivery to the details you provided.</LegalParagraph>
        <LegalParagraph><strong>8.4</strong> If you buy on behalf of a company or organisation, you represent that you have the authority and internal approvals to do so, and that organisation is bound by these Terms.</LegalParagraph>
      </LegalSection>
      <LegalSection title="9. Redemption and Brand Terms">
        <LegalParagraph><strong>9.1</strong> Each Voucher is subject to the Brand’s own terms (validity, minimum spend, stores, exclusions, and combinability). You must read them before purchase.</LegalParagraph>
        <LegalParagraph><strong>9.2</strong> Vouchers are valid only for the stated period. Expired, partly used, lost, stolen, shared, or used Vouchers are not refunded, extended, or replaced by the Company. Vouchers are not redeemable for cash.</LegalParagraph>
      </LegalSection>
      <LegalSection title="10. Disclaimer – No Responsibility After Delivery">
        <LegalParagraph><strong>10.1</strong> Once payment is received and the Voucher is generated and delivered to the details provided, the Company’s obligation for that order is fully discharged.</LegalParagraph>
        <LegalParagraph><strong>10.2</strong> To the maximum extent permitted by law, the Company, its directors, officers, employees, and affiliates are not liable for: (a) the quality, safety, price, availability, or service of anything obtained using a Voucher; (b) a Brand’s refusal, failure, or inability to honour a Voucher, including closure, insolvency, or change of terms; (c) any dispute with a Brand, Distribution Partner, Reward Partner, or Payment Partner; (d) Vouchers that are redeemed, partly redeemed, expired, or used; (e) loss, theft, or misuse after delivery; (f) incorrect details; and (g) acts or omissions of any third party, telecom operator, or messaging platform.</LegalParagraph>
        <LegalParagraph><strong>10.3</strong> Redemption and goods or services complaints must be raised with the Brand. We may, as a courtesy and without obligation, share order details with the Brand or Distribution Partner.</LegalParagraph>
        <LegalParagraph><strong>10.4</strong> Nothing here excludes liability that cannot lawfully be excluded, including your statutory rights under the Consumer Protection Act, 2019.</LegalParagraph>
      </LegalSection>
      <LegalSection title="11. No Cancellation, Return or Refund">
        <LegalParagraph>Vouchers are digital goods delivered instantly. All sales are final. There is no cancellation, return, exchange, or refund once a Voucher is generated or delivered, except where payment was debited but no Voucher was delivered; the Brand or Distribution Partner confirms a wholly unused Voucher is invalid or non-functional through no act of yours; or a refund is required by law. Approved refunds are made only to the original payment source within 7 to 10 working days of approval. Request a refund within 7 days of purchase at gift360@gift360.io with the order ID.</LegalParagraph>
      </LegalSection>
      <LegalSection title="12. Blocked and Non-Legitimate Transactions">
        <LegalParagraph><strong>12.1</strong> The Company may, directly and without prior notice, block, suspend, freeze, or cancel any account, order, Voucher, delivery, payment instrument, or use of Reward Partner points where it suspects or is informed of: a stolen, cloned, unauthorised, or disputed payment instrument; a chargeback or reversal; fraud, impersonation, or false details; money laundering, terror financing, or sanctions breach; bulk purchase, resale, or offer abuse; or a request from a bank, Payment Partner, Brand, Distribution Partner, Reward Partner, regulator, court, or law-enforcement agency.</LegalParagraph>
        <LegalParagraph><strong>12.2</strong> On blocking, the Voucher may be deactivated and need not be re-issued; amounts may be held pending investigation; any refund is made only to the original source after verification, net of charges and deductions permitted by law; and deletion or consent-withdrawal requests do not lift the block.</LegalParagraph>
        <LegalParagraph><strong>12.3</strong> For blocked accounts and non-legitimate transactions, the Company may collect, verify, and retain your identity and transaction details (name, mobile, email, ID or KYC documents where requested, device identifiers, IP address, masked payment references, order and delivery records), will not erase them on a deletion or consent-withdrawal request, may disclose them to banks, partners, regulators, courts, and law-enforcement agencies, and may bar the related identifiers from future use.</LegalParagraph>
        <LegalParagraph><strong>12.4</strong> The Company is not liable to you or any Third-Party Recipient for action taken in good faith under this clause. Reinstatement is at the Company’s sole discretion after verification.</LegalParagraph>
      </LegalSection>
      <LegalSection title="13. Prohibited Conduct">
        <LegalParagraph>You must not use the Platform unlawfully or in breach of the PMLA, FEMA, or other law; use unauthorised payment instruments; resell Vouchers or buy in bulk for resale without written agreement; use bots, scrapers, or automated tools; probe, disrupt, or reverse-engineer the Platform or introduce malware; abuse offers, referrals, or cashback or hold multiple accounts to do so; or impersonate anyone. Breach may lead to suspension, cancellation without refund to the extent permitted by law, and reporting to authorities.</LegalParagraph>
      </LegalSection>
      <LegalSection title="14. Intellectual Property">
        <LegalParagraph>The Gift360 name, logo, trade dress, software, Website, apps, and content belong to the Company or its licensors. You receive a limited, revocable, non-exclusive, non-transferable licence for personal, non-commercial Platform use. Third-party names and marks belong to their owners; their display does not imply endorsement. You may not copy, modify, distribute, create derivative works, or use our name or logo without written consent.</LegalParagraph>
      </LegalSection>
      <LegalSection title="15. App Store Terms (Android and iOS)">
        <LegalParagraph>If you download the app from Google Play or Apple App Store, these Terms are between you and the Company only. Google, Apple, and their affiliates are not parties, have no maintenance or support obligation, and are not responsible for app-related claims. For iOS, Apple and its subsidiaries are third-party beneficiaries and may enforce these Terms; if the app fails to conform to a warranty, you may notify Apple for a refund of any purchase price, and Apple has no other warranty obligation. You must comply with applicable store terms and represent that you are not located in an embargoed country or listed as a restricted party. Updates may cause features to stop working on older versions or unsupported devices.</LegalParagraph>
      </LegalSection>
      <LegalSection title="16. Disclaimer of Warranties">
        <LegalParagraph>The Platform is provided “as is” and “as available”. To the extent permitted by law, the Company disclaims express or implied warranties, including merchantability, fitness for purpose, uninterrupted or error-free service, security from malware, and accuracy of content, discounts, or availability.</LegalParagraph>
      </LegalSection>
      <LegalSection title="17. Limitation of Liability">
        <LegalParagraph><strong>17.1</strong> To the maximum extent permitted by law, the Company’s total aggregate liability for any claim arising from the Platform or these Terms, in contract, tort (including negligence), or otherwise, is limited to the amount you actually paid the Company for the specific order giving rise to the claim.</LegalParagraph>
        <LegalParagraph><strong>17.2</strong> The Company is not liable for indirect, incidental, special, consequential, exemplary, or punitive loss, or loss of profit, revenue, data, goodwill, or opportunity.</LegalParagraph>
        <LegalParagraph><strong>17.3</strong> The Company is not liable for delay or failure caused by events beyond its reasonable control, including natural disaster, epidemic, war, governmental or regulatory action, power or network failure, cyber-attack, strikes, and failure of banks, Payment Partners, Distribution Partners, Brands, Reward Partners, or cloud providers.</LegalParagraph>
      </LegalSection>
      <LegalSection title="18. Indemnity">
        <LegalParagraph>You will indemnify and hold harmless the Company, its directors, officers, employees, affiliates, and partners against claims, losses, penalties, and expenses (including reasonable legal fees) arising from your breach of these Terms or law, misuse of the Platform or a Voucher, content or Recipient details submitted without authority, or infringement of a third-party right.</LegalParagraph>
      </LegalSection>
      <LegalSection title="19. Grievance Redressal">
        <LegalParagraph>Support: gift360@gift360.io, Monday to Friday, 10:00 AM to 6:00 PM IST. Grievance Officer: Suresh S, CFO, One78 SabbPe Technology Solutions India Pvt. Ltd., HSR Layout, Sec 6, Bengaluru 560102; privacy@sabbpe.com. We acknowledge complaints within 48 hours and aim to resolve them within 30 days, or earlier where law requires. Consumers may also contact the National Consumer Helpline (1915) or competent Consumer Commission.</LegalParagraph>
      </LegalSection>
      <LegalSection title="20. Changes, Suspension and Survival">
        <LegalParagraph>We may change the Platform, offers, or these Terms at any time. Material changes will be notified on the Platform, by email, or in-app; continued use is acceptance. Clauses 3, 8, 10, 11, 12, 14, 17, 18, 21, and 22 survive termination or account deletion.</LegalParagraph>
      </LegalSection>
      <LegalSection title="21. Governing Law and Disputes">
        <LegalParagraph>Indian law governs these Terms. Disputes are first referred to the Grievance Officer. If unresolved in 30 days, they are finally settled by arbitration under the Arbitration and Conciliation Act, 1996, before a sole arbitrator appointed by the Company and acceptable to the parties. Seat and venue: Bengaluru. Language: English. Subject to this, courts at Bengaluru, Karnataka have exclusive jurisdiction. Nothing limits a consumer’s right to approach a Consumer Commission with jurisdiction under the Consumer Protection Act, 2019.</LegalParagraph>
      </LegalSection>
      <LegalSection title="22. General">
        <LegalParagraph>These Terms, the Privacy Policy, and the Account Deletion Policy are the entire agreement on their subject. If a provision is invalid, the rest continues. Failure to enforce is not a waiver. The Company may assign these Terms to an affiliate or successor; you may not assign without written consent. Notices may be given by email, SMS, WhatsApp, in-app message, or posting on the Platform.</LegalParagraph>
      </LegalSection>
    </LegalDocument>
  );
}
