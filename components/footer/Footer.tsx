// components/footer/Footer.tsx
import Link from 'next/link';
import { LOGIN_URL, REGISTER_URL } from '@/components/header/navigation';

const LINKEDIN_URL = 'https://www.linkedin.com/company/qavaa-innovate-team/';
const TECH_FAIR_URL = 'https://www.ready2ignite.com/#/buyTickets/selectTickets?lang=en';

type FooterLinkProps = {
  label: string;
  href: string;
  /** Site externe : nouvel onglet, sans accès à window.opener */
  external?: boolean;
  /** Route handler (connexion SSO) : lien HTML classique, jamais préchargé par next/link */
  native?: boolean;
};

// Aucun lien « # » : une entrée n'apparaît que si sa page existe (ajouter ici Privacy, Terms,
// Contact… quand les pages ou adresses officielles seront disponibles).
const FOOTER_COLUMNS: { title: string; links: FooterLinkProps[] }[] = [
  {
    title: 'Learn',
    links: [
      { label: 'Browse courses', href: '/courses' },
      { label: 'Career tracks', href: '/career-tracks' },
      { label: 'Practice labs', href: '/labs' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Sign up', href: REGISTER_URL, native: true },
      { label: 'Log in', href: LOGIN_URL, native: true },
      { label: 'Dashboard', href: '/dashboard' },
      { label: 'Settings', href: '/dashboard/settings' },

    ],
  },
  {
    title: 'Qavaa Innovate',
    links: [
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Terms of use', href: '/terms' },
      { label: 'Refund policy', href: '/refund-policy' },
      { label: 'System status', href: '/status' },
      { label: 'Tech Fair 2026', href: TECH_FAIR_URL, external: true },
      { label: 'LinkedIn', href: LINKEDIN_URL, external: true },
    ],
  },
];

const linkClass = 'hover:text-neutral-900 transition-colors';

function FooterLink({ label, href, external, native }: FooterLinkProps) {
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={linkClass}>
        {label}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    );
  }
  if (native) return <a href={href} className={linkClass}>{label}</a>;
  return <Link href={href} className={linkClass}>{label}</Link>;
}

export default function Footer() {
  return (
    <footer className="w-full bg-white text-neutral-600 text-sm border-t border-neutral-200/60 pt-16 pb-8 px-6 md:px-12 lg:px-20">
      <div className="max-w-7xl mx-auto flex flex-col gap-16">

        {/* Section Supérieure : Logo + Colonnes de liens */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8">

          {/* 1. Colonne de Gauche : Brand & Reseaux */}
          <div className="lg:col-span-4 flex flex-col gap-6">

            {/* Logo Hashnode */}
            <Link href="/" className="flex items-center gap-2 text-neutral-900 font-extrabold text-2xl tracking-tight">
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-400 text-white text-base">
                QI
              </span>
              <span>Ignite</span>
            </Link>

            {/* Description */}
            <p className="text-neutral-500 text-sm leading-relaxed max-w-sm">
              Qavaa Digital Readiness Lab — an 8-week hands-on coding program for people who learn by building.
            </p>

            {/* Réseau social : seule la page LinkedIn officielle existe pour l'instant */}
            <div className="flex items-center gap-4 text-neutral-600 pt-2">
              <a
                href={LINKEDIN_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Qavaa Innovate on LinkedIn (opens in a new tab)"
                className="hover:text-neutral-900 transition-colors"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 10.9v8.37H9.25V10.9H6.46M7.86 6.78a1.63 1.63 0 1 0 0 3.26 1.63 1.63 0 0 0 0-3.26z" />
                </svg>
              </a>
            </div>

            {/* Lien vers la page de statut, qui contrôle les services en direct (/status) */}
            <Link
              href="/status"
              className="mt-2 inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-xs font-medium text-neutral-700 w-fit shadow-2xs hover:border-neutral-400"
            >
              <span className="w-2 h-2 rounded-full bg-neutral-400" aria-hidden="true" />
              <span>System status</span>
            </Link>

          </div>

          {/* 2. Colonnes de liens (droite) : uniquement des pages existantes ou des sites officiels */}
          <nav aria-label="Footer" className="lg:col-span-8 grid grid-cols-2 md:grid-cols-3 gap-8">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title} className="flex flex-col gap-3">
                <h4 className="text-xs font-semibold text-neutral-900 tracking-wide uppercase">{column.title}</h4>
                <ul className="flex flex-col gap-2.5 text-neutral-500">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink {...link} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

        </div>

        {/* Section Inférieure : Copyright & Legal Links */}
        <div className="pt-8 border-t border-neutral-200/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© 2026 Ignite — Qavaa Innovate.</p>

        </div>

      </div>
    </footer>
  );
}
