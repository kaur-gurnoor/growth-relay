"use client";

import { useState } from "react";
import { Mail, CheckCircle2 } from "lucide-react";
import Button from "@/components/ui/Button";
import FormField from "@/components/ui/FormField";
import { inputClass } from "@/components/ui/inputStyles";
import { useToast } from "@/components/ToastProvider";
import { contactSchema, sanitizeText } from "@/lib/validation";

export default function ContactPage() {
  const { notify } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (submitting) return;

    const parsed = contactSchema.safeParse({
      name: sanitizeText(name),
      email: email.trim(),
      message: sanitizeText(message),
    });

    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        fieldErrors[String(issue.path[0])] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    setSubmitting(false);
    setSent(true);
    notify("success", "Message sent.");
  }

  if (sent) {
    return (
      <div className="mx-auto max-w-lg px-5 py-24 text-center">
        <CheckCircle2 className="mx-auto text-pine" size={32} aria-hidden="true" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Message sent</h1>
        <p className="mt-2 text-graphite">Thanks for reaching out, we&apos;ll get back to you soon.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-5 py-14">
      <div className="flex items-center gap-2.5 text-pine">
        <Mail size={20} aria-hidden="true" />
        <span className="font-mono text-sm">Contact</span>
      </div>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink">Get in touch</h1>
      <p className="mt-3 text-graphite">
        Questions about how Growth Relay works, a partnership idea, or something that broke, tell
        us here.
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
        <FormField label="Your name" htmlFor="name" error={errors.name} required>
          <input id="name" className={inputClass} value={name} onChange={(event) => setName(event.target.value)} />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email} required>
          <input id="email" type="email" className={inputClass} value={email} onChange={(event) => setEmail(event.target.value)} />
        </FormField>
        <FormField label="Message" htmlFor="message" error={errors.message} required>
          <textarea id="message" rows={5} className={inputClass} value={message} onChange={(event) => setMessage(event.target.value)} />
        </FormField>
        <Button type="submit" disabled={submitting}>
          {submitting ? "Sending…" : "Send message"}
        </Button>
      </form>
    </div>
  );
}
