"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState, useEffect, useRef } from "react";
import { joinWaitlist, sendContactMessage } from "@/app/actions/forms";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { track } from "@/lib/analytics";
import { getAttribution } from "@/lib/attribution";
import {
  initialFormState,
  type FieldName,
  type FormState,
} from "@/lib/form-state";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

const fieldProps = {
  name: { autoComplete: "name", required: true, minLength: 2, maxLength: 100 },
  email: {
    type: "email",
    autoComplete: "email",
    required: true,
    maxLength: 254,
  },
  phone: { type: "tel", autoComplete: "tel", maxLength: 20 },
  message: { required: true, minLength: 10, maxLength: 2000 },
} satisfies Record<FieldName, React.ComponentProps<"input">>;

const controlClass =
  "mt-1 block w-full rounded-lg border border-input bg-card px-3 py-2.5 text-base text-foreground aria-invalid:border-destructive";

function PublicForm({
  form,
  action,
  fields,
  onSuccess,
  children,
}: {
  form: "waitlist" | "contact";
  action: Action;
  fields: FieldName[];
  onSuccess: () => void;
  children?: React.ReactNode;
}) {
  const t = useTranslations("Forms");
  const locale = useLocale();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    async (previous, formData) => {
      formData.set("attribution", JSON.stringify(getAttribution()));
      try {
        const next = await action(previous, formData);
        if (next.status === "success") onSuccess();
        return next;
      } catch {
        // The request never reached the server, for example when offline.
        const values = Object.fromEntries(
          fields.map((name) => [name, String(formData.get(name) ?? "")]),
        );
        return { status: "unavailable", invalidFields: [], values };
      }
    },
    initialFormState,
  );

  useEffect(() => {
    if (state.status === "invalid") {
      formRef.current
        ?.querySelector<HTMLElement>("[aria-invalid=true]")
        ?.focus();
    }
  }, [state]);

  if (state.status === "success") {
    return (
      <p
        role="status"
        className="rounded-lg border border-primary bg-card px-4 py-3 font-medium text-foreground"
      >
        {t(`${form}.success`)}
      </p>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {children}
      <div aria-hidden="true" className="sr-only">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      {fields.map((name) => {
        const id = `${form}-${name}`;
        const isInvalid = state.invalidFields.includes(name);
        const common = {
          id,
          name,
          defaultValue: state.values[name],
          "aria-invalid": isInvalid || undefined,
          "aria-describedby": isInvalid ? `${id}-error` : undefined,
        };
        return (
          <div key={name}>
            <label htmlFor={id} className="text-sm font-medium">
              {t(`fields.${name}`)}
            </label>
            {name === "message" ? (
              <textarea
                {...common}
                {...fieldProps.message}
                rows={5}
                className={controlClass}
              />
            ) : (
              <input
                {...common}
                {...fieldProps[name]}
                className={controlClass}
              />
            )}
            {isInvalid && (
              <p
                id={`${id}-error`}
                className="mt-1 text-sm font-medium text-destructive"
              >
                {t(`errors.${name}`)}
              </p>
            )}
          </div>
        );
      })}

      {(state.status === "rateLimited" || state.status === "unavailable") && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {t(`errors.${state.status}`)}
        </p>
      )}

      <Button type="submit" size="xl" disabled={pending}>
        {pending ? t("sending") : t(`${form}.submit`)}
      </Button>
      <p className="text-sm leading-relaxed">
        {t(`${form}.privacy`)}{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          {t("privacyLink")}
        </Link>
      </p>
    </form>
  );
}

export function WaitlistForm({ course }: { course: string }) {
  return (
    <PublicForm
      form="waitlist"
      action={joinWaitlist}
      fields={["email", "phone"]}
      onSuccess={() => void track("waitlist_joined", { course })}
    >
      <input type="hidden" name="course" value={course} />
    </PublicForm>
  );
}

export function ContactForm() {
  return (
    <PublicForm
      form="contact"
      action={sendContactMessage}
      fields={["name", "email", "phone", "message"]}
      onSuccess={() => void track("lead_submitted")}
    />
  );
}
