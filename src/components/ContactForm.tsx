"use client";

import { useEffect, useRef, useState } from "react";
import { copy, site } from "@/config/site";

const FIELDS = ["name", "email", "message"] as const;
type Field = (typeof FIELDS)[number];
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;
type Status = "idle" | "sending" | "sent" | "failed";

const EMPTY: Values = { name: "", email: "", message: "" };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const text = copy.contactSection;

function errorFor(field: Field, value: string): string | undefined {
  if (!value.trim()) return text.messages[field];
  if (field === "email" && !EMAIL_RE.test(value.trim())) return text.messages.emailInvalid;
  return undefined;
}

export default function ContactForm() {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>("idle");
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (status === "sent") successRef.current?.focus({ preventScroll: true });
  }, [status]);

  const onChange = (field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    // A shown error goes away as soon as it is fixed; new ones wait for blur.
    if (errors[field]) setErrors((current) => ({ ...current, [field]: errorFor(field, value) }));
  };

  const onBlur = (field: Field) => {
    if (values[field].trim()) {
      setErrors((current) => ({ ...current, [field]: errorFor(field, values[field]) }));
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const found: Errors = {};
    for (const field of FIELDS) {
      const error = errorFor(field, values[field]);
      if (error) found[field] = error;
    }
    setErrors(found);
    const first = FIELDS.find((field) => found[field]);
    if (first) {
      setStatus("idle");
      formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }

    const company = String(new FormData(e.currentTarget).get("company") ?? "");
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, company, elapsed: Date.now() - startedAt.current }),
      });
      const result = (await res.json()) as { code?: string };
      if (!res.ok || result.code !== "sent") {
        setStatus("failed");
        return;
      }
      setValues(EMPTY);
      setStatus("sent");
      (window as unknown as { __hqCelebrateSend?: () => void }).__hqCelebrateSend?.();
    } catch {
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <div ref={successRef} className="contact-success" role="status" tabIndex={-1}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
        <h3>{text.messages.successTitle}</h3>
        <p>{text.messages.success}</p>
        <button
          type="button"
          className="pill-btn"
          onClick={() => {
            startedAt.current = Date.now();
            setStatus("idle");
          }}
        >
          <span>{text.another}</span>
        </button>
      </div>
    );
  }

  const fieldProps = (field: Field) => ({
    id: `cf-${field}`,
    className: "field__input",
    name: field,
    required: true,
    value: values[field],
    placeholder: text.placeholders[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      onChange(field, e.target.value),
    onBlur: () => onBlur(field),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `cf-${field}-error` : undefined,
  });

  const label = (field: Field) => (
    <label className="field__label" htmlFor={`cf-${field}`}>
      {text.fields[field]}
    </label>
  );

  const error = (field: Field) =>
    errors[field] && (
      <p className="field__error" id={`cf-${field}-error`}>
        {errors[field]}
      </p>
    );

  const mailtoHref = `mailto:${site.email}?subject=${encodeURIComponent(
    `Portfolio contact from ${values.name}`,
  )}&body=${encodeURIComponent(values.message)}`;

  return (
    <form ref={formRef} className="contact-form" onSubmit={onSubmit} noValidate>
      <div className="field">
        {label("name")}
        <input {...fieldProps("name")} type="text" autoComplete="name" />
        {error("name")}
      </div>

      <div className="field">
        {label("email")}
        <input {...fieldProps("email")} type="email" inputMode="email" autoComplete="email" />
        {error("email")}
      </div>

      <div className="field field--message">
        {label("message")}
        <textarea {...fieldProps("message")} rows={4} />
        {error("message")}
      </div>

      <div className="visually-hidden" aria-hidden="true">
        <label htmlFor="cf-company">Company</label>
        <input id="cf-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="contact-form__status" role="alert">
        {status === "failed" && (
          <p>
            {text.messages.fail}{" "}
            {site.email && <a href={mailtoHref}>{text.emailInstead}</a>}
          </p>
        )}
      </div>

      <button
        className="pill-btn pill-btn--accent contact-form__submit"
        type="submit"
        aria-disabled={status === "sending"}
      >
        <span>{status === "sending" ? text.sending : text.submit}</span>
      </button>
    </form>
  );
}
