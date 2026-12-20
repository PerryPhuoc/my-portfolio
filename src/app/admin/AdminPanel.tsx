"use client";

import { useState } from "react";
import styles from "./admin-panel.module.css";

export default function AdminPanel() {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ code }),
      });

      const data = await response.json();

      setMessage(data.message);
    } catch {
      setMessage("Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.card}>
        <p className={styles.eyebrow}>PRIVATE WORKSPACE</p>
        <div className={styles.brandMark}>P</div>
        <h1>Owner access</h1>
        <p className={styles.description}>
          Enter the six-digit code from your authenticator app.
        </p>

        <label htmlFor="auth-code">Authenticator code</label>
        <input
          id="auth-code"
          className={styles.input}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(event) =>
            setCode(event.target.value.replace(/\D/g, ""))
          }
          placeholder="000000"
        />

        <button
          type="button"
          className={styles.submit}
          onClick={handleVerify}
          disabled={loading || code.length !== 6}
        >
          {loading ? "Verifying..." : "Continue"}
          <span aria-hidden="true">→</span>
        </button>

        {message && <p className={styles.message} role="status">{message}</p>}
      </section>
    </main>
  );
}