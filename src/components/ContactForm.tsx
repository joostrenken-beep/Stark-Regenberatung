import { useId, useRef, useState, type FormEvent } from 'react';
import { contact } from '../content';
import { FORMSPREE_ENDPOINT, isFormConfigured, pages } from '../config/site';

type Errors = Partial<Record<'name' | 'email' | 'message' | 'privacy', string>>;
type Status = 'idle' | 'sending' | 'success' | 'error' | 'not-configured';

const f = contact.form;

function validate(data: FormData): Errors {
  const e: Errors = {};
  if (!String(data.get('name') ?? '').trim()) e.name = f.errors.name;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(data.get('email') ?? '').trim())) e.email = f.errors.email;
  if (String(data.get('message') ?? '').trim().length < 10) e.message = f.errors.message;
  if (!data.get('privacy')) e.privacy = f.errors.privacy;
  return e;
}

/** Kontaktformular über Formspree, mit Validierung, Status-Meldungen und Datenschutz-Checkbox. */
export function ContactForm() {
  const uid = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>('idle');

  const id = (n: string) => `${uid}-${n}`;

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = new FormData(form);
    const errs = validate(data);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    if (data.get('_gotcha')) return; // Spam-Schutz
    if (!isFormConfigured()) {
      setStatus('not-configured');
      requestAnimationFrame(() => statusRef.current?.focus());
      return;
    }
    setStatus('sending');
    try {
      const res = await fetch(FORMSPREE_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('success');
      form.reset();
    } catch {
      setStatus('error');
    }
    requestAnimationFrame(() => statusRef.current?.focus());
  }

  const fieldProps = (name: keyof Errors) => ({
    id: id(name),
    name,
    'aria-invalid': errors[name] ? true : undefined,
    'aria-describedby': errors[name] ? id(`${name}-err`) : undefined,
    onChange: () => errors[name] && setErrors((e) => ({ ...e, [name]: undefined })),
  });
  const err = (name: keyof Errors) =>
    errors[name] && (
      <p className="field-error" id={id(`${name}-err`)}>
        {errors[name]}
      </p>
    );

  return (
    <form ref={formRef} className="form" noValidate onSubmit={onSubmit} aria-describedby={id('req-hint')}>
      <p id={id('req-hint')} className="muted" style={{ fontSize: '0.9rem', margin: 0 }}>
        <span className="req" aria-hidden="true">*</span> {f.required}
      </p>
      <div className="form-row">
        <div className="field">
          <label htmlFor={id('name')}>
            {f.name} <span className="req" aria-hidden="true">*</span>
          </label>
          <input type="text" autoComplete="name" required {...fieldProps('name')} />
          {err('name')}
        </div>
        <div className="field">
          <label htmlFor={id('organization')}>{f.organization}</label>
          <input id={id('organization')} name="organization" type="text" autoComplete="organization" />
        </div>
      </div>
      <div className="form-row">
        <div className="field">
          <label htmlFor={id('email')}>
            {f.email} <span className="req" aria-hidden="true">*</span>
          </label>
          <input type="email" autoComplete="email" inputMode="email" required {...fieldProps('email')} />
          {err('email')}
        </div>
        <div className="field">
          <label htmlFor={id('phone')}>{f.phone}</label>
          <input id={id('phone')} name="phone" type="tel" autoComplete="tel" />
        </div>
      </div>
      <div className="field">
        <label htmlFor={id('message')}>
          {f.message} <span className="req" aria-hidden="true">*</span>
        </label>
        <textarea required {...fieldProps('message')} />
        {err('message')}
      </div>
      <div className="field">
        <div className="checkbox">
          <input type="checkbox" value="ja" required {...fieldProps('privacy')} />
          <label htmlFor={id('privacy')}>
            {f.privacy}{' '}
            <a href={pages.datenschutz} target="_blank" rel="noopener">
              {f.privacyLink}
            </a>
            <span className="req" aria-hidden="true">
              {' '}
              *
            </span>
          </label>
        </div>
        {err('privacy')}
      </div>
      <input type="text" name="_gotcha" className="honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <input type="hidden" name="_subject" value="Neue Anfrage über die Website – stark! Regenberatung" />
      <div>
        <button className="btn btn-primary" type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? f.sending : f.submit}
        </button>
      </div>
      <div aria-live="polite">
        {(status === 'success' || status === 'error' || status === 'not-configured') && (
          <p ref={statusRef} tabIndex={-1} className={`form-status ${status === 'success' ? 'success' : 'error'}`} role={status === 'success' ? 'status' : 'alert'}>
            {status === 'success' ? f.success : status === 'error' ? f.error : f.notConfigured}
          </p>
        )}
      </div>
    </form>
  );
}
