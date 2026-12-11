import { PRIVACY_POLICY_HTML } from './privacyPolicyHtml';
import { LOAN_EXAMPLE_HTML } from './loanExampleHtml';
import { COPYRIGHT_HTML } from './copyrightHtml';

export type LegalContentKey = 'privacy' | 'loanExample' | 'copyright';

export const LEGAL_CONTENT: Record<LegalContentKey, { title: string; html: string }> = {
  privacy: {
    title: 'Privacy Policy',
    html: PRIVACY_POLICY_HTML,
  },
  loanExample: {
    title: 'Loan Example',
    html: LOAN_EXAMPLE_HTML,
  },
  copyright: {
    title: 'Copyright',
    html: COPYRIGHT_HTML,
  },
};
