import styles from "../[doc]/legal.module.css";

/**
 * How a Jiffit customer deletes their account — the public page Google Play's
 * Data safety form asks for ("Delete account URL").
 *
 * Play shows this link on the store listing, so it has to be readable without
 * the app and without signing in, name the app, give the steps, and say which
 * data is deleted and which is kept, and for how long. What it says here is
 * what deleteCustomerAccount (backend, customer-auth.service.ts) actually
 * does; change the two together.
 */

export const metadata = {
  title: "Delete your account — Jiffit customer app",
  description: "How to delete your Jiffit account, and what happens to your data.",
};

export default function DeleteAccountPage() {
  return (
    <main className={styles.page}>
      <article className={styles.sheet}>
        <header className={styles.header}>
          <p className={styles.brand}>Jiffit</p>
          <h1 className={styles.title}>Delete your account</h1>
          <p className={styles.audience}>Jiffit — customer app (by Jiffit Technology Pvt Ltd)</p>
        </header>

        <div className={styles.body}>
          <h2>Delete it from the app</h2>
          <ol>
            <li>Open the <strong>Jiffit</strong> app and sign in with your mobile number.</li>
            <li>Go to <strong>Account</strong> (the profile tab).</li>
            <li>Tap <strong>Delete Account</strong>.</li>
            <li>Read the confirmation and tap <strong>Delete account</strong>.</li>
          </ol>
          <p>
            Your account is closed straight away: you are signed out on every device, and the
            account can no longer be used or signed in to.
          </p>

          <h2>No longer have the app?</h2>
          <p>
            Email <a href="mailto:support@jiffit.in?subject=Delete%20my%20Jiffit%20account">support@jiffit.in</a>{" "}
            from any address with the subject <strong>&ldquo;Delete my Jiffit account&rdquo;</strong> and the
            mobile number the account is registered with. We will confirm that the number is yours and
            close the account within 7 working days.
          </p>

          <h2>What is deleted</h2>
          <ul>
            <li>Your sign-in: every device is signed out and the account cannot be signed in to again.</li>
            <li>Your mobile number and email are removed from the account, so the same number can sign up again later as a new, empty account.</li>
            <li>Notifications: your device is removed, and WhatsApp and push messages stop.</li>
            <li>Any wallet balance left in the account is forfeited. Spend it on a booking first if you want to use it.</li>
          </ul>

          <h2>What is kept, and for how long</h2>
          <ul>
            <li>
              Past bookings, invoices, payments and wallet transactions, with the name and service
              address on them, are kept as business and tax records for as long as Indian tax and
              accounting law requires (generally up to 8 years), and then deleted.
            </li>
            <li>They are not used for marketing, and are seen only by Jiffit staff who need them.</li>
          </ul>

          <h2>Delete some or all of your data without closing the account</h2>
          <p>
            To have your personal details erased from those records as well, or to delete specific
            data while keeping your account, email{" "}
            <a href="mailto:support@jiffit.in?subject=Data%20deletion%20request">support@jiffit.in</a> with
            your registered mobile number and what you would like deleted. We reply within 7 working
            days and will tell you if anything must be kept by law.
          </p>
        </div>

        <footer className={styles.footer}>
          Jiffit Limited · F. No. A/42, Ashoka Tower, Chankya Puri, New Capital Patna, Danapur
          Cantt, Patna, Bihar 801503, India · <a href="mailto:support@jiffit.in">support@jiffit.in</a>
        </footer>
      </article>
    </main>
  );
}
