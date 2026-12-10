"use server";

import { Resend } from "resend";

export interface ContactState {
  status: "idle" | "success" | "error";
  name?: string; // nombre saludado en la terminal de éxito
  error?: string; // mensaje legible para la UI
  values?: { name: string; email: string; msg: string }; // se devuelven en error para conservar lo escrito
}

const MAX_NAME = 80;
const MAX_EMAIL = 254;
const MAX_MSG = 2000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Quita saltos de línea y caracteres de control (evita inyección en el asunto)
const sanitizeLine = (s: string) => s.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();

const field = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

export async function sendContactMessage(_prev: ContactState, formData: FormData): Promise<ContactState> {
  const values = {
    name: field(formData, "name").trim(),
    email: field(formData, "email").trim(),
    msg: field(formData, "msg").trim(),
  };

  // Honeypot: si un bot lo rellena, fingimos éxito sin enviar nada.
  if (field(formData, "website").trim() !== "") {
    return { status: "success", name: sanitizeLine(values.name).slice(0, MAX_NAME) || "JUGADOR" };
  }

  const fail = (error: string): ContactState => ({ status: "error", error, values });

  if (!values.name || !values.email || !values.msg) return fail("Completa nombre, correo y mensaje.");
  if (values.name.length > MAX_NAME) return fail(`El nombre no puede superar ${MAX_NAME} caracteres.`);
  if (values.email.length > MAX_EMAIL || !EMAIL_RE.test(values.email)) return fail("Ingresa un correo válido.");
  if (values.msg.length > MAX_MSG) return fail(`El mensaje no puede superar ${MAX_MSG} caracteres.`);

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error("[contact] Faltan variables de entorno: RESEND_API_KEY, CONTACT_TO_EMAIL o CONTACT_FROM_EMAIL");
    return fail("No pudimos enviar tu mensaje. Inténtalo de nuevo más tarde.");
  }

  const safeName = sanitizeLine(values.name);

  try {
    const { error } = await new Resend(apiKey).emails.send({
      from,
      to,
      replyTo: values.email,
      subject: `Contacto Arcade Vault: ${safeName}`,
      text: `Nombre: ${safeName}\nCorreo: ${values.email}\n\nMensaje:\n${values.msg}\n`,
    });
    if (error) {
      console.error("[contact] Resend error:", error.name, error.message);
      return fail("No pudimos enviar tu mensaje. Inténtalo de nuevo.");
    }
  } catch (err) {
    console.error("[contact] Fallo inesperado al enviar:", err);
    return fail("No pudimos enviar tu mensaje. Inténtalo de nuevo.");
  }

  return { status: "success", name: safeName };
}
