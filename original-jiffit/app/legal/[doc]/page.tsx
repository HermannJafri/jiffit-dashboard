import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import styles from "./legal.module.css";

/**
 * The public copies of the policies the apps show.
 *
 * Google Play will not accept an app without a privacy policy URL it can open
 * without signing in, and neither store listing can point at a screen inside
 * the apps themselves. These pages are that URL.
 *
 * The text comes from the same settings the apps read, so there is one copy of
 * each policy and no second place to remember to update: edit it under
 * Settings in the dashboard and this page changes with it.
 *
 * Deliberately outside the (dashboard) route group — nothing here is behind a
 * login, because a policy nobody can read is not a published policy.
 */

const API_ORIGIN = (
  process.env.JIFFIT_API_ORIGIN ?? "https://jiffit-backend-v2-igply.ondigitalocean.app"
).replace(/\/$/, "");

interface LegalDoc {
  title: string;
  /** Which app this belongs to, shown under the title. */
  audience: string;
  group: "heroContent" | "customerContent";
  key: "privacyPolicy" | "termsAndConditions";
}

const DOCS: Record<string, LegalDoc> = {
  privacy: {
    title: "Privacy Policy",
    audience: "Jiffit — customer app",
    group: "customerContent",
    key: "privacyPolicy",
  },
  terms: {
    title: "Terms and Conditions",
    audience: "Jiffit — customer app",
    group: "customerContent",
    key: "termsAndConditions",
  },
  "hero-privacy": {
    title: "Privacy Policy",
    audience: "Jiffit Hero — service partner app",
    group: "heroContent",
    key: "privacyPolicy",
  },
  "hero-terms": {
    title: "Terms and Conditions",
    audience: "Jiffit Hero — service partner app",
    group: "heroContent",
    key: "termsAndConditions",
  },
};

type PublicSettings = Record<string, Record<string, string> | undefined>;

/**
 * Re-read every ten minutes rather than on every hit.
 *
 * A policy changes a few times a year and is fetched by crawlers, so serving
 * it from cache keeps the API out of the path of a page that has to be up.
 */
export const revalidate = 600;

async function fetchDoc(doc: LegalDoc): Promise<string | null> {
  try {
    const response = await fetch(`${API_ORIGIN}/api/v1/settings/public`, {
      next: { revalidate },
    });
    if (!response.ok) return null;
    const body = (await response.json()) as { data?: PublicSettings };
    const value = body.data?.[doc.group]?.[doc.key];
    return value?.trim() ? value : null;
  } catch {
    return null;
  }
}

export async function generateStaticParams() {
  return Object.keys(DOCS).map((docSlug) => ({ doc: docSlug }));
}

export async function generateMetadata({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const entry = DOCS[doc];
  if (!entry) return { title: "Not found" };
  return {
    title: `${entry.title} — ${entry.audience}`,
    description: `${entry.title} for ${entry.audience}.`,
  };
}

export default async function LegalPage({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const entry = DOCS[doc];
  if (!entry) notFound();

  const markdown = await fetchDoc(entry);

  return (
    <main className={styles.page}>
      <article className={styles.sheet}>
        <header className={styles.header}>
          <p className={styles.brand}>Jiffit</p>
          <h1 className={styles.title}>{entry.title}</h1>
          <p className={styles.audience}>{entry.audience}</p>
        </header>

        {markdown ? (
          <div className={styles.body}>
            <ReactMarkdown>{markdown}</ReactMarkdown>
          </div>
        ) : (
          // Said plainly rather than shown as an empty page: a blank policy
          // reads as a policy that does not exist.
          <p className={styles.missing}>
            This policy is being updated and is temporarily unavailable. Please write to{" "}
            <a href="mailto:support@jiffit.in">support@jiffit.in</a> for a copy.
          </p>
        )}

        <footer className={styles.footer}>
          Jiffit Limited · F. No. A/42, Ashoka Tower, Chankya Puri, New Capital Patna, Danapur
          Cantt, Patna, Bihar 801503, India · <a href="mailto:support@jiffit.in">support@jiffit.in</a>
        </footer>
      </article>
    </main>
  );
}
