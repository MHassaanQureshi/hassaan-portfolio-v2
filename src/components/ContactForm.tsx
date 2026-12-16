"use client";

import { useRef, useState } from "react";
import { copy } from "@/config/site";

type Field = "name" | "email" | "message";
type Errors = Partial<Record<Field, string>>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function ContactForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const startedAt = useRef(Date.now());

  const validate = (data: FormData): Errors => {
    const next: Errors = {};
    if (!String(data.get("name") ?? "").trim()) next.name = copy.contactSection.messages.name;
    const email = String(data.get("email") ?? "").trim();
    if (!email) next.email = copy.contactSection.messages.email;
    else if (!EMAIL_RE.test(email)) next.email = copy.contactSection.messages.emailInvalid;
    if (!String(data.get("message") ?? "").trim()) {
      next.message = copy.contactSection.messages.message;
    }
    return next;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const found = validate(data);
    setErrors(found);

    if (Object.keys(found).length) {
      const first = (["name", "email", "message"] as Field[]).find((f) => found[f]);
      if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      setStatus(null);
      return;
    }

    setPending(true);
    setStatus(null);
    setSent(false);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name")),
          email: String(data.get("email")),
          message: String(data.get("message")),
          company: String(data.get("company") ?? ""),
          elapsed: Date.now() - startedAt.current,
        }),
      });
      const result = await res.json() as { code?: string };

      if (res.ok && result.code === "sent") {
        setStatus({ kind: "success", text: copy.contactSection.messages.success });
        setSent(true);
        form.reset();
        startedAt.current = Date.now();
        const win = window as unknown as { __hqCelebrateSend?: () => void };
        win.__hqCelebrateSend?.();
      } else {
        setStatus({ kind: "error", text: copy.contactSection.messages.fail });
      }
    } catch {
      setStatus({ kind: "error", text: copy.contactSection.messages.fail });
    } finally {
      setPending(false);
    }
  };

  const errorEntries = (["name", "email", "message"] as Field[])
    .filter((f) => errors[f])
    .map((f) => ({ field: f, id: `cf-${f}`, message: errors[f]! }));

  return (
    <form ref={formRef} className="contact-form" onSubmit={onSubmit} noValidate>
      {errorEntries.length > 0 && (
        <div className="contact__error-summary" role="alert">
          <p>Please check the following fields:</p>
          <ul>
            {errorEntries.map((err) => (
              <li key={err.field}>
                <a href={`#${err.id}`}>{err.message}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="field">
        <label className="field__label" htmlFor="cf-name">
          {copy.contactSection.fields.name}
        </label>
        <input
          id="cf-name"
          className="field__input"
          name="name"
          type="text"
          autoComplete="name"
          required
          aria-invalid={errors.name ? "true" : undefined}
          aria-describedby={errors.name ? "cf-name-error" : undefined}
        />
        {errors.name && (
          <p className="field__error" id="cf-name-error">
            <span className="visually-hidden">Error: </span>
            {errors.name}
          </p>
        )}
      </div>

      <div className="field">
        <label className="field__label" htmlFor="cf-email">
          {copy.contactSection.fields.email}
        </label>
        <input
          id="cf-email"
          className="field__input"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={errors.email ? "true" : undefined}
          aria-describedby={errors.email ? "cf-email-error" : undefined}
        />
        {errors.email && (
          <p className="field__error" id="cf-email-error">
            <span className="visually-hidden">Error: </span>
            {errors.email}
          </p>
        )}
      </div>

      <div className="field field--message">
        <label className="field__label" htmlFor="cf-message">
          {copy.contactSection.fields.message}
        </label>
        <textarea
          id="cf-message"
          className="field__input"
          name="message"
          rows={4}
          required
          placeholder={copy.contactSection.placeholder}
          aria-invalid={errors.message ? "true" : undefined}
          aria-describedby={errors.message ? "cf-message-error" : undefined}
        />
        {errors.message && (
          <p className="field__error" id="cf-message-error">
            <span className="visually-hidden">Error: </span>
            {errors.message}
          </p>
        )}
      </div>

      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="cf-company">Company</label>
        <input id="cf-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div aria-live="polite" className="mono contact-form__status">
        {status?.text}
      </div>

      <div className="contact-form__actions">
        <button
          className="pill-btn pill-btn--accent"
          type="submit"
          disabled={pending}
          aria-busy={pending}
        >
          <span>{pending ? "Sending…" : sent ? `${copy.sent} ✓` : copy.contactSection.submit}</span>
        </button>
      </div>
    </form>
  );
}
