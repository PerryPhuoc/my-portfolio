import { requireAdminPage } from "@/lib/admin-page-auth";
import styles from "./page.module.css";

export default async function AdminSettingsPage() {
  await requireAdminPage();

  const isProduction = process.env.NODE_ENV === "production";
  const provider = process.env.AI_PROVIDER?.toLowerCase();
  const openAiConfigured = Boolean(process.env.OPENAI_API_KEY);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  const aiProviderConfigured =
    provider === "openai"
      ? openAiConfigured
      : provider === "gemini"
        ? geminiConfigured
        : !provider && (openAiConfigured || geminiConfigured);
  const providerInvalid =
    Boolean(provider) && provider !== "openai" && provider !== "gemini";
  const selectedProvider =
    provider === "openai" || provider === "gemini"
      ? provider
      : openAiConfigured
        ? "openai"
        : geminiConfigured
          ? "gemini"
          : null;

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>WORKSPACE / SETTINGS</p>
        <h1>Configuration.</h1>
        <p className={styles.description}>
          Environment status for portfolio persistence and CV generation.
          Secret values are never displayed here.
        </p>
      </header>

      <section className={styles.cards} aria-label="Configuration status">
        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.icon} aria-hidden="true">01</span>
            <span className={isProduction ? styles.badgeOff : styles.badgeOn}>
              {isProduction ? "READ ONLY" : "EDITABLE"}
            </span>
          </div>
          <p className={styles.cardLabel}>Project storage</p>
          <h2>Git-managed JSON</h2>
          <p className={styles.cardDescription}>
            {isProduction
              ? "Production is read-only. Edit src/data/projects.json locally and push through Git."
              : "Development project edits write directly to src/data/projects.json on disk."}
          </p>
          <div className={styles.envList}>
            <span>src/data/projects.json</span>
            <span>{isProduction ? "READ ONLY" : "LOCAL WRITE"}</span>
          </div>
        </article>

        <article className={styles.card}>
          <div className={styles.cardTop}>
            <span className={styles.icon} aria-hidden="true">02</span>
            <span className={aiProviderConfigured ? styles.badgeOn : styles.badgeOff}>
              {providerInvalid
                ? "CHECK CONFIG"
                : aiProviderConfigured
                  ? "READY"
                  : "FALLBACK"}
            </span>
          </div>
          <p className={styles.cardLabel}>CV generation</p>
          <h2>
            {providerInvalid
              ? "Invalid provider"
              : selectedProvider
                ? `${selectedProvider === "openai" ? "OpenAI" : "Gemini"} provider`
                : "Keyword matching"}
          </h2>
          <p className={styles.cardDescription}>
            {providerInvalid
              ? "AI_PROVIDER must be openai or gemini."
              : aiProviderConfigured
                ? "AI-assisted tailoring is enabled. Provider keys are configured server-side."
                : "The CV tool uses its local keyword-matching preview until a provider key is configured."}
          </p>
          <div className={styles.envList}>
            <span>AI_PROVIDER (optional)</span>
            <span>OPENAI_API_KEY</span>
            <span>GEMINI_API_KEY</span>
            <span>GEMINI_MODEL (optional)</span>
          </div>
        </article>
      </section>
    </main>
  );
}
