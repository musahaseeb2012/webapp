"use client";

import { useState } from "react";
import { site } from "@/lib/site";

type Status = "idle" | "sending" | "done" | "error" | "closed";

const messages: Record<Status, string> = {
  idle: "One email when a new guide is published. Unsubscribe any time.",
  sending: "Signing you up…",
  done: "You’re on the list. Watch for the next guide.",
  error: "That didn’t go through. Check your connection and try again.",
  closed: "Sign-up isn’t open yet, so your address was not sent or saved.",
};

export function Newsletter() {
  const [status, setStatus] = useState<Status>("idle");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!site.newsletter.endpoint) return setStatus("closed");
    setStatus("sending");
    try {
      const response = await fetch(site.newsletter.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: new FormData(form).get("email") }),
      });
      if (!response.ok) throw new Error(`Newsletter endpoint returned ${response.status}`);
      form.reset();
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  return (
    <section aria-labelledby="newsletter-title" className="max-w-md">
      <h2 id="newsletter-title" className="text-2xl">Get the next guide by email</h2>
      <form onSubmit={submit} className="mt-5 flex flex-col gap-2.5 xs:flex-row">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input id="newsletter-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className="field" />
        <button type="submit" disabled={status === "sending"} className="button disabled:opacity-60">Sign up</button>
      </form>
      <p role="status" className={`mt-3 text-sm ${status === "error" ? "text-poor" : status === "done" ? "text-good" : "text-muted"}`}>
        {messages[status]}
      </p>
    </section>
  );
}
