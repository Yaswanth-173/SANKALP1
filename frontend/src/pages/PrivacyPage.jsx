import { Link } from 'react-router'
import Logo from '../components/Logo.jsx'
import { appLocale } from '../i18n/locale.js'

// Change this date whenever the policy text changes.
const UPDATED = '2026-12-22'
// Shown in the reader's language, e.g. "22 December 2026" or "22 డిసెంబర్ 2026".
const updatedLabel = () =>
  new Date(`${UPDATED}T12:00:00+05:30`).toLocaleDateString(appLocale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' })

function Section({ title, children }) {
  return (
    <section className="mt-9">
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-ink/70">{children}</div>
    </section>
  )
}

function List({ items }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 marker:text-gold-500">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  )
}

export default function PrivacyPage() {
  return (
    <div className="min-h-svh bg-navy-950">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-4 py-6 sm:px-6">
        <Link to="/" aria-label="Sankalp home">
          <Logo />
        </Link>
        <span className="text-sm font-medium text-ink/60">Privacy</span>
      </header>

      <main className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">Privacy policy</h1>
        <p className="mt-2 text-sm text-ink/50">Last updated {updatedLabel()}</p>
        <p className="mt-6 text-[15px] leading-relaxed text-ink/70">
          Sankalp is a construction management platform for homeowners, supervisors, contractors and suppliers. This page
          explains what information Sankalp stores, why, and who helps us run the service. We do not sell your data and we
          do not show ads.
        </p>

        <Section title="What we store">
          <List
            items={[
              'Account details: your name, username, email address, optional phone number, role and preferences (theme, language, email notifications).',
              'If you apply as a supervisor, contractor or material supplier: the details on your application (city and state, experience, qualification or trade, company name, a short description; for suppliers also the business name, GSTIN, shop address and map location, and delivery area), the admin\'s decision and, once approved, your Sankalp ID.',
              'Your password, stored only as a one-way bcrypt hash. Nobody at Sankalp can read it.',
              'Email verification and password-reset codes, stored only as hashes. They expire after 5 minutes and are deleted automatically shortly after.',
              'Sign-in records: the time of each sign-in attempt (successful or failed), the IP address it came from, and your browser, operating system and device type. These help protect accounts and show administrators how the platform is used.',
              'What you add to Sankalp: projects, tasks, progress updates, budgets and expenses, notes, calendar events, contacts and messages, supplier listings, materials and prices, orders and reviews.',
              'Files you upload, such as project photos and documents, when file uploads are enabled.',
            ]}
          />
        </Section>

        <Section title="How we use it">
          <List
            items={[
              'To create your account, sign you in and keep your session secure.',
              'To send emails you need: verification and password-reset codes, application decisions and Sankalp IDs, notices when you are added to a project, and new-order notices for suppliers.',
              'To show your projects and data to you and to the people you share a project with (for example, a supervisor you add).',
              'Approved supervisors and contractors are shown to signed-in homeowners with their name, Sankalp ID, city and the work details from their application. Their email address and phone number are not shown.',
              'An approved supplier has a listing that signed-in users can see: business name, what they sell, shop address and map location, delivery area, and the contact phone, WhatsApp number and email given in the application. Suppliers can change the phone numbers in their portal.',
              'When you place an order, the supplier sees your name, email address and phone number (if you added one) so they can arrange delivery and payment with you.',
              'Administrators see applications in full so they can decide on them.',
              'To detect misuse, such as repeated failed sign-ins, and to give administrators overall counts of sign-ups and sign-ins.',
            ]}
          />
        </Section>

        <Section title="Cookies and browser storage">
          <p>
            Sankalp uses one cookie, <code className="rounded bg-ink/10 px-1 text-ink/80">token</code>, to keep you signed
            in. It cannot be read by page scripts and lasts until you close the browser, or 30 days if you tick
            &ldquo;Remember me&rdquo;. Your browser also stores your theme, language and last selected project so the app
            opens the way you left it. There are no advertising or tracking cookies.
          </p>
        </Section>

        <Section title="Services that help run Sankalp">
          <List
            items={[
              'MongoDB Atlas (database, hosted in Mumbai, India) stores the information above.',
              'Render hosts the Sankalp server; Vercel hosts the website and forwards its requests to the server.',
              "Google's Gmail service sends Sankalp's emails from our own Gmail account. Sankalp can only send mail through it; it cannot read anyone's mailbox.",
              'Cloudinary stores the photos and receipts you upload.',
              'OpenStreetMap shows maps and turns place names or your device location into coordinates when you search for a place or use your location. Open-Meteo provides weather for a project location. Google Fonts provides the website fonts. These services receive your IP address and the search or location involved, never your account details.',
            ]}
          />
        </Section>

        <Section title="How long we keep it">
          <p>
            Account information, sign-in records and the content you add are kept while your account exists. Verification
            and reset codes are deleted automatically within about 20 minutes. If an administrator deactivates an account,
            it is signed out everywhere and can no longer be used.
          </p>
          <p>
            When you delete a progress update, an expense or a project, or remove or replace a photo or receipt, the file is
            deleted from Cloudinary as well, normally within minutes.
          </p>
        </Section>

        <Section title="Your choices">
          <List
            items={[
              'You can view and change your profile details and preferences in Settings at any time.',
              'You can ask for a copy of your data, a correction, or the deletion of your account and its data by replying to any email Sankalp has sent you. We will answer within 30 days.',
            ]}
          />
        </Section>

        <Section title="Security">
          <p>
            Connections to Sankalp are encrypted (HTTPS). Passwords and codes are hashed, sessions can be revoked, and
            sign-in, code and upload requests are rate-limited. No system is perfectly secure, but we work to protect
            your information.
          </p>
        </Section>

        <Section title="Changes">
          <p>If this policy changes, we will update this page and its date above.</p>
        </Section>

        <div className="mt-12 border-t border-ink/10 pt-6 text-sm">
          <Link to="/" className="font-medium text-gold-400 hover:text-gold-300">
            Back to Sankalp
          </Link>
        </div>
      </main>
    </div>
  )
}
