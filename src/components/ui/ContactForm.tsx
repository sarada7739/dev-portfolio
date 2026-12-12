"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@astryxdesign/core/Button";
import { FieldStatus } from "@astryxdesign/core/FieldStatus";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput, type TextInputProps } from "@astryxdesign/core/TextInput";
import { Turnstile } from "@marsidev/react-turnstile";
import type { ContactInput } from "@/lib/contact-schema";

type FieldErrors = Partial<Record<keyof ContactInput, string>>;
type SubmitStatus = "idle" | "submitting" | "success" | "error";

const formMessages = {
  ja: {
    "@astryx.field.required": "必須",
    "@astryx.button.loading": "送信中です",
  },
};

function fieldProps(message?: string) {
  return {
    containerClassName: "contact-field",
    controlClassName: "contact-control",
    isRequired: true,
    size: "lg",
    statusVariant: "detached",
    status: message ? { type: "error", message } : undefined,
  } satisfies Partial<TextInputProps>;
}

export default function ContactForm() {
  const verificationErrorId = useId();
  const turnstileRef = useRef<HTMLDivElement>(null);
  const submittingRef = useRef(false);
  const [showTurnstile, setShowTurnstile] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");

  useEffect(() => {
    const element = turnstileRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShowTurnstile(true);
          observer.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setErrors({});
    setStatus("submitting");
    try {
      const { contactSchema } = await import("@/lib/contact-schema");
      const result = contactSchema.safeParse({
        name,
        email,
        message,
        turnstileToken,
      });
      if (!result.success) {
        const fieldErrors: FieldErrors = {};
        for (const issue of result.error.issues) {
          const key = issue.path[0] as keyof ContactInput;
          if (!fieldErrors[key]) fieldErrors[key] = issue.message;
        }
        setErrors(fieldErrors);
        setStatus("idle");
        return;
      }
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(result.data),
      });
      setStatus(response.ok ? "success" : "error");
    } catch {
      setStatus("error");
    } finally {
      submittingRef.current = false;
    }
  }

  return (
    <div className="contact-form">
      <InternationalizationProvider locale="ja" overrides={formMessages}>
        <form
          onSubmit={handleSubmit}
          onFocusCapture={() => setShowTurnstile(true)}
          noValidate
        >
          <div className="contact-identity">
            <TextInput
              {...fieldProps(errors.name)}
              label="お名前"
              autoComplete="name"
              value={name}
              onChange={setName}
            />
            <TextInput
              {...fieldProps(errors.email)}
              label="メールアドレス"
              type="email"
              autoComplete="email"
              value={email}
              onChange={setEmail}
            />
          </div>
          <TextArea
            {...fieldProps(errors.message)}
            label="本文"
            autoComplete="off"
            rows={5}
            value={message}
            onChange={setMessage}
          />
          <div className="contact-actions">
            <div
              role="group"
              aria-label="スパム対策の認証"
              aria-describedby={
                errors.turnstileToken ? verificationErrorId : undefined
              }
            >
              <div ref={turnstileRef} className="turnstile-slot">
                {showTurnstile ? (
                  <Turnstile
                    siteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
                    options={{ size: "compact" }}
                    onSuccess={setTurnstileToken}
                    onExpire={() => setTurnstileToken("")}
                  />
                ) : null}
              </div>
              {errors.turnstileToken ? (
                <FieldStatus
                  id={verificationErrorId}
                  type="error"
                  message={errors.turnstileToken}
                  variant="detached"
                />
              ) : null}
            </div>
            <Button
              type="submit"
              label="送信する"
              variant="primary"
              isLoading={status === "submitting"}
              className="action-button action-primary"
            />
          </div>
        </form>
      </InternationalizationProvider>
      <div role="status" aria-atomic="true">
        {status === "success" ? (
          <p className="text-small text-ink">
            お問い合わせを送信しました。返信をお待ちください。
          </p>
        ) : null}
        {status === "error" ? (
          <p className="text-small text-coral-text">
            送信できませんでした。時間をおいて、もう一度お試しください。
          </p>
        ) : null}
      </div>

      <p className="privacy-notice">
        いただいた情報はお問い合わせへの返信にのみ使用します。送信時に
        Cloudflare Turnstile と Resend を利用します。詳しくは
        <Link href="/privacy">プライバシーポリシー</Link>
        をご覧ください。
      </p>
    </div>
  );
}
