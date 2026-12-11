import type { Metadata } from 'next';
import Link from 'next/link';

import { LegalPage, LegalSection } from '@/components/legal/LegalPage';
import { SUPPORT_EMAIL } from '@/lib/refundPolicy';
import { PAGE_DESCRIPTIONS } from '@/lib/seo';

export const metadata: Metadata = { title: 'Privacy policy', description: PAGE_DESCRIPTIONS.privacy };

const mail = <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-[#4f3fd6] underline">{SUPPORT_EMAIL}</a>;

// Brouillon à faire relire par un juriste (Qavaa Innovate, responsable du traitement)
export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      intro="This policy explains what personal data Ignite collects, why we use it, who we share it with, and how you can access, export or delete it."
    >
      <LegalSection title="Who we are">
        <p>Ignite (learn2ignite.com) is operated by Qavaa Innovate, which is responsible for your personal data. Contact: {mail}.</p>
      </LegalSection>

      <LegalSection title="Data we collect">
        <ul className="list-disc pl-5">
          <li><strong>Account:</strong> name, email address and/or phone number, password (stored hashed, never in clear text), or your Google account identity if you sign in with Google.</li>
          <li><strong>Profile (optional):</strong> photo, bio, date of birth and language.</li>
          <li><strong>Learning activity:</strong> enrolments, lesson progress, video position, quiz answers and scores, code written in labs.</li>
          <li><strong>Purchases:</strong> orders, amounts and payment status. Card details are handled by the payment provider and are never stored by Ignite.</li>
          <li><strong>Technical:</strong> session cookies needed to keep you signed in. Ignite does not use advertising or tracking cookies.</li>
        </ul>
      </LegalSection>

      <LegalSection title="How we use it">
        <ul className="list-disc pl-5">
          <li>To provide the service: your account, your courses, your progress and your lab work.</li>
          <li>To process purchases and send transactional emails (address verification, password reset, enrolment confirmation).</li>
          <li>To keep the platform secure and to fix problems.</li>
        </ul>
        <p>We do not sell your personal data and we do not use it for advertising.</p>
      </LegalSection>

      <LegalSection title="Who we share it with">
        <p>
          Only with the providers that run the service for us: hosting (Google Cloud, European Union), email delivery (Brevo) and
          payment processing. Course instructors see the enrolment and progress of learners in their own courses.
        </p>
      </LegalSection>

      <LegalSection title="How long we keep it">
        <p>
          Your data is kept while your account is open. When you delete your account, your personal data is deleted within
          30 days, except purchase records that we must keep for accounting and legal reasons.
        </p>
      </LegalSection>

      <LegalSection title="Your rights: access, export and deletion">
        <p>You can view and update your account and profile at any time in <Link href="/dashboard/settings" className="font-semibold underline">Settings</Link>.</p>
        <p>
          To <strong>export</strong> a copy of your data or to <strong>delete your account</strong>, email {mail} from the address of
          your account. We reply within 30 days. You can also ask us to correct your data or to restrict or object to its use.
        </p>
        <p>If you are not satisfied with our answer, you can complain to your data protection authority.</p>
      </LegalSection>

      <LegalSection title="Changes">
        <p>We will update this page if the policy changes and show the new date at the top.</p>
      </LegalSection>
    </LegalPage>
  );
}
