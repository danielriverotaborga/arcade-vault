"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { sendContactMessage, type ContactState } from "../about/actions";

const INITIAL: ContactState = { status: "idle" };

function ContactFormInner({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(sendContactMessage, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);

  // Reinicia la animación `shake` en cada error (sin estado extra: manipula la clase directamente).
  useEffect(() => {
    const form = formRef.current;
    if (state.status !== "error" || !form) return;
    form.classList.remove("shake");
    void form.offsetWidth;
    form.classList.add("shake");
    const t = setTimeout(() => form.classList.remove("shake"), 400);
    return () => clearTimeout(t);
  }, [state]);

  return (
    <form ref={formRef} className="contact-form" action={formAction} noValidate>
      {state.status === "success" ? (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span>
            <span className="dot y"></span>
            <span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line">
              <span className="prompt">vault@arcade:~$</span> ./send_message --to=team
            </div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success" role="status">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {(state.name ?? "").toUpperCase()}.
              <span className="caret">_</span>
            </div>
            <div className="mt-[18px]">
              <button className="btn ghost" type="button" onClick={onReset}>
                ENVIAR OTRO MENSAJE
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="field">
            <label htmlFor="cf-name">NOMBRE</label>
            <input
              id="cf-name"
              name="name"
              placeholder="px_kai"
              autoComplete="name"
              defaultValue={state.values?.name}
            />
          </div>
          <div className="field">
            <label htmlFor="cf-email">CORREO ELECTRÓNICO</label>
            <input
              id="cf-email"
              name="email"
              type="email"
              placeholder="jugador@vault.gg"
              autoComplete="email"
              defaultValue={state.values?.email}
            />
          </div>
          <div className="field">
            <label htmlFor="cf-msg">MENSAJE</label>
            <textarea
              id="cf-msg"
              name="msg"
              rows={5}
              placeholder="Cuéntanos qué tienes en mente…"
              defaultValue={state.values?.msg}
            />
          </div>
          {/* Honeypot: invisible para personas, los bots lo rellenan */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
            <label htmlFor="cf-website">NO RELLENAR</label>
            <input id="cf-website" name="website" tabIndex={-1} autoComplete="off" />
          </div>
          {state.status === "error" && (
            <p role="alert" className="mb-3 border border-[var(--magenta)] px-3 py-2 text-[13px] leading-normal text-[var(--magenta)]">
              {state.error}
            </p>
          )}
          <button className="btn xl press w-full disabled:cursor-not-allowed disabled:opacity-60" type="submit" disabled={pending} aria-busy={pending}>
            {pending ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
        </>
      )}
    </form>
  );
}

export default function ContactForm() {
  // Cambiar la key remonta el formulario: estado de la action y campos vuelven a cero.
  const [formKey, setFormKey] = useState(0);
  return <ContactFormInner key={formKey} onReset={() => setFormKey((k) => k + 1)} />;
}
