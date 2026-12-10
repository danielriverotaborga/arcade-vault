/**
 * Formulario de contacto (estático en el Paso 3; se conecta a la Server Action en el Paso 5).
 */
export default function ContactForm() {
  return (
    <form className="contact-form">
      <div className="field">
        <label htmlFor="cf-name">NOMBRE</label>
        <input id="cf-name" name="name" placeholder="px_kai" autoComplete="name" />
      </div>
      <div className="field">
        <label htmlFor="cf-email">CORREO ELECTRÓNICO</label>
        <input id="cf-email" name="email" type="email" placeholder="jugador@vault.gg" autoComplete="email" />
      </div>
      <div className="field">
        <label htmlFor="cf-msg">MENSAJE</label>
        <textarea id="cf-msg" name="msg" rows={5} placeholder="Cuéntanos qué tienes en mente…" />
      </div>
      {/* Honeypot: invisible para personas, los bots lo rellenan */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="cf-website">NO RELLENAR</label>
        <input id="cf-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button className="btn xl press w-full" type="submit">
        ▶&nbsp; ENVIAR MENSAJE
      </button>
    </form>
  );
}
