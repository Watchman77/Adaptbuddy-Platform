import React from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from 'constants/routes';

const footerLinks = [
  { label: 'Privacy & safety', href: `${ROUTES.TRUST_AND_SAFETY}#privacy` },
  { label: 'Accessibility', href: `${ROUTES.TRUST_AND_SAFETY}#accessibility` },
  { label: 'Product evidence', href: ROUTES.EVIDENCE },
];

const LandingFooter: React.FC = () => (
  <footer className="border-t border-slate-200/80 bg-white/60 py-10 backdrop-blur-sm">
    <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6 lg:px-8">
      <div className="space-y-1 text-center text-sm text-slate-600 sm:text-left">
        <p>© {new Date().getFullYear()} AdaptBuddy — built with care.</p>
        <p>
          ADAPTBUDDY LTD is registered in England and Wales. Company number:{' '}
          <a
            href="https://find-and-update.company-information.service.gov.uk/company/17605818"
            className="font-medium underline underline-offset-2 hover:text-adapt-navy"
          >
            17605818
          </a>
          .
        </p>
      </div>
      <nav className="flex flex-wrap items-center justify-center gap-6" aria-label="Footer">
        {footerLinks.map((link) => (
          <Link
            key={link.label}
            to={link.href}
            className="text-sm font-medium text-slate-600 transition hover:text-adapt-navy"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </div>
  </footer>
);

export default LandingFooter;
