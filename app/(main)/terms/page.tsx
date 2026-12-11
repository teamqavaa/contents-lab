import type { Metadata } from 'next';
import Link from 'next/link';

import { LegalPage, LegalSection } from '@/components/legal/LegalPage';
import { REFUND_POLICY_PATH, REFUND_WINDOW_DAYS, SUPPORT_EMAIL } from '@/lib/refundPolicy';
import { PAGE_DESCRIPTIONS } from '@/lib/seo';

export const metadata: Metadata = { title: 'Terms of use', description: PAGE_DESCRIPTIONS.terms };

const mail = <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-[#4f3fd6] underline">{SUPPORT_EMAIL}</a>;

// Brouillon à faire relire par un juriste (Qavaa Innovate)
export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of use"
      intro="These terms apply when you create an Ignite account, buy a course or use the platform at learn2ignite.com. By using Ignite, you accept them."
    >
      <LegalSection title="The service">
        <p>Ignite is an online learning platform operated by Qavaa Innovate. It offers courses, career tracks, quizzes and hands-on coding labs.</p>
      </LegalSection>

      <LegalSection title="Your account">
        <ul className="list-disc pl-5">
          <li>You sign in with a single Qavaa account. Keep your password secret: you are responsible for activity on your account.</li>
          <li>Give accurate information and keep your email address up to date: we use it for important messages about your account and purchases.</li>
          <li>You can close your account at any time by emailing {mail}.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Purchases and access">
        <ul className="list-disc pl-5">
          <li>Prices are shown in US dollars (USD) before you pay. Each order is charged once.</li>
          <li>After payment, you get personal access to the course for as long as it is offered on Ignite. Access cannot be shared or resold.</li>
          <li>
            Refunds: {REFUND_WINDOW_DAYS}-day money-back guarantee, see the{' '}
            <Link href={REFUND_POLICY_PATH} className="font-semibold underline">refund policy</Link>.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Acceptable use">
        <ul className="list-disc pl-5">
          <li>Do not copy, download or redistribute course content, except where a resource is offered for download.</li>
          <li>Do not use the labs to run harmful code, attack other systems or overload the platform.</li>
          <li>Do not try to access other users’ accounts or data.</li>
        </ul>
        <p>We may suspend an account that breaks these rules.</p>
      </LegalSection>

      <LegalSection title="Content">
        <p>Course content belongs to Qavaa Innovate or to its instructors. The code you write in labs is yours.</p>
      </LegalSection>

      <LegalSection title="Availability and liability">
        <p>
          We work to keep Ignite available and accurate, but the service is provided as is and may be interrupted for maintenance.
          Current availability is shown on the <Link href="/status" className="font-semibold underline">status page</Link>.
          Nothing in these terms limits your rights as a consumer under the law.
        </p>
      </LegalSection>

      <LegalSection title="Personal data">
        <p>See the <Link href="/privacy" className="font-semibold underline">privacy policy</Link>.</p>
      </LegalSection>

      <LegalSection title="Contact and changes">
        <p>Questions: {mail}. We will update this page if these terms change and show the new date at the top.</p>
      </LegalSection>
    </LegalPage>
  );
}
