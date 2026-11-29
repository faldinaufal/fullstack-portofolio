// SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
// Copyright (c) 2026 Farhan Aldi Naufal

import type { EmailPayloads, EmailTemplate } from '@tempora/db/emails';

export interface RenderedEmail {
  subject: string;
  text: string;
  html: string;
}

const escapeHtml = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const BRAND = '#c24a33';
const ACCENT = '#d1543f';
const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";

/** A tappable button that survives Outlook: a table cell with the colour, a padded link inside. */
function ctaButton(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px 0 2px"><tr><td style="background:${BRAND};border-radius:10px">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:13px 28px;font-family:${SANS};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none">${escapeHtml(label)} &rarr;</a>
</td></tr></table>`;
}

/** The one-time code, big and monospaced (letter-spacing stands in for separate tiles). */
function codeBlock(code: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:8px 0 4px"><tr><td align="center" style="background:#faf7f4;border:1px solid #efe9e3;border-radius:14px;padding:20px 16px">
<div style="font-family:${SANS};font-size:11px;font-weight:600;letter-spacing:1.5px;color:#a0968d">ONE-TIME CODE</div>
<div style="font-family:'Courier New',Consolas,monospace;font-size:36px;font-weight:700;letter-spacing:10px;color:#1b2a33;margin-top:10px;padding-left:10px">${escapeHtml(code)}</div>
</td></tr></table>`;
}

interface LayoutOptions {
  code?: string;
  cta?: { href: string; label: string };
  /** Small print under the action (validity, "ignore if this wasn't you"). */
  note?: string;
}

/**
 * One accessible, email-client-safe column: a serif wordmark, a white card with a heading,
 * the paragraphs, an optional code or button, small print, and a footer. Real text, no images
 * (nothing to block or break), inline styles only, and no unproven compliance claims.
 */
function layout(title: string, paragraphs: string[], opts: LayoutOptions = {}): string {
  const body = paragraphs
    .map((p) => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#44403c">${p}</p>`)
    .join('');
  const code = opts.code ? codeBlock(opts.code) : '';
  const cta = opts.cta ? ctaButton(opts.cta.href, opts.cta.label) : '';
  const note = opts.note
    ? `<p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#8a7f77">${opts.note}</p>`
    : '';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:0;background:#f4f1ee">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ee"><tr><td align="center" style="padding:28px 16px">
<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="max-width:560px;width:100%">
<tr><td style="padding:2px 4px 16px;font-family:Georgia,'Times New Roman',serif;font-size:22px;font-weight:700;color:${BRAND};letter-spacing:0.3px">Tempora</td></tr>
<tr><td style="background:#ffffff;border:1px solid #ece7e2;border-radius:16px;padding:34px 30px">
<div style="width:38px;height:4px;background:${ACCENT};border-radius:2px;margin:0 0 18px"></div>
<h1 style="margin:0 0 18px;font-family:${SANS};font-size:23px;line-height:1.25;font-weight:700;color:#1b2a33">${escapeHtml(title)}</h1>
${body}${code}${cta}${note}
</td></tr>
<tr><td style="padding:18px 8px 0;font-family:${SANS};font-size:12px;line-height:1.6;color:#8a7f77">
<strong style="color:#6b625b">Tempora</strong> &middot; booking and invoicing for studios and clinics<br>
This is an automated message — please don't reply to it.
</td></tr>
</table></td></tr></table>
</body></html>`;
}

type Renderer<T extends EmailTemplate> = (payload: EmailPayloads[T]) => RenderedEmail;

const RENDERERS: { [T in EmailTemplate]: Renderer<T> } = {
  'console.login_code': ({ name, code, expiresInMinutes }) => ({
    subject: `${code} is your Tempora Console code`,
    text: `Hi ${name},\n\nYour login code is ${code}. It expires in ${expiresInMinutes} minutes.\n\nIf you did not try to log in, change your password.`,
    html: layout(
      'Your Console login code',
      [`Hi ${escapeHtml(name)},`, 'Use this code to finish signing in to the Tempora Console:'],
      {
        code,
        note: `It expires in ${expiresInMinutes} minutes. If you did not try to log in, change your password.`,
      },
    ),
  }),

  'console.password_reset': ({ name, resetUrl, expiresInMinutes }) => ({
    subject: 'Reset your Tempora Console password',
    text: `Hi ${name},\n\nOpen this link to choose a new password (valid for ${expiresInMinutes} minutes):\n${resetUrl}\n\nIf you did not ask for this, ignore this email.`,
    html: layout(
      'Reset your password',
      [`Hi ${escapeHtml(name)},`, 'Choose a new password to get back into the Tempora Console.'],
      {
        cta: { href: resetUrl, label: 'Choose a new password' },
        note: `This link is valid for ${expiresInMinutes} minutes. If you did not ask for this, you can ignore this email.`,
      },
    ),
  }),

  'console.password_changed': ({ name }) => ({
    subject: 'Your Tempora Console password was changed',
    text: `Hi ${name},\n\nYour password was just changed and you were logged out everywhere.\nIf this was not you, reset your password now and contact your business owner.`,
    html: layout('Password changed', [
      `Hi ${escapeHtml(name)},`,
      'Your password was just changed and you were logged out on every device.',
      'If this was not you, reset your password now and contact your business owner.',
    ]),
  }),

  'portal.verify_email': ({ name, verifyUrl, expiresInHours }) => ({
    subject: 'Confirm your email for Tempora',
    text: `Hi ${name},\n\nConfirm your email address (valid for ${expiresInHours} hours):\n${verifyUrl}\n\nIf you did not create a Tempora account, ignore this email.`,
    html: layout(
      'Confirm your email address',
      [
        `Hi ${escapeHtml(name)},`,
        'Confirm this is your email to activate your Tempora account and secure your bookings.',
      ],
      {
        cta: { href: verifyUrl, label: 'Confirm email address' },
        note: `This link is valid for ${expiresInHours} hours. If you did not create a Tempora account, you can ignore this email.`,
      },
    ),
  }),

  'portal.password_reset': ({ name, resetUrl, expiresInMinutes }) => ({
    subject: 'Reset your Tempora password',
    text: `Hi ${name},\n\nOpen this link to choose a new password (valid for ${expiresInMinutes} minutes):\n${resetUrl}\n\nIf you did not ask for this, ignore this email.`,
    html: layout(
      'Reset your password',
      [`Hi ${escapeHtml(name)},`, 'Choose a new password to get back into your Tempora account.'],
      {
        cta: { href: resetUrl, label: 'Choose a new password' },
        note: `This link is valid for ${expiresInMinutes} minutes. If you did not ask for this, you can ignore this email.`,
      },
    ),
  }),

  'portal.password_changed': ({ name }) => ({
    subject: 'Your Tempora password was changed',
    text: `Hi ${name},\n\nYour password was just changed and you were logged out on every device.\nIf this was not you, reset your password now.`,
    html: layout('Password changed', [
      `Hi ${escapeHtml(name)},`,
      'Your password was just changed and you were logged out on every device.',
      'If this was not you, reset your password now.',
    ]),
  }),

  'portal.booking_confirmed': (p) => {
    const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(
      p.priceCents / 100,
    );
    const place = p.address ? `${p.branchName}, ${p.address}` : p.branchName;
    return {
      subject: `Booking confirmed: ${p.serviceName} at ${p.businessName}`,
      text: `Hi ${p.name},\n\nYour booking is confirmed.\n\n${p.serviceName} with ${p.therapist}\n${p.when}\n${place}\nPaid: ${price} (invoice ${p.invoiceNumber})\n\nDetails: ${p.bookingUrl}`,
      html: layout(
        'Booking confirmed',
        [
          `Hi ${escapeHtml(p.name)},`,
          `Your booking at <strong>${escapeHtml(p.businessName)}</strong> is confirmed.`,
          `<strong>${escapeHtml(p.serviceName)}</strong> with ${escapeHtml(p.therapist)}<br>${escapeHtml(p.when)}<br>${escapeHtml(place)}`,
          `Paid: ${price} (invoice ${escapeHtml(p.invoiceNumber)})`,
        ],
        { cta: { href: p.bookingUrl, label: 'View your booking' } },
      ),
    };
  },

  'portal.booking_reminder': (p) => {
    const place = p.address ? `${p.branchName}, ${p.address}` : p.branchName;
    return {
      subject: `Reminder: ${p.serviceName} at ${p.businessName} tomorrow`,
      text: `Hi ${p.name},

A reminder of your booking.

${p.serviceName} with ${p.therapist}
${p.when}
${place}

Details: ${p.bookingUrl}`,
      html: layout(
        'Booking reminder',
        [
          `Hi ${escapeHtml(p.name)},`,
          `A reminder of your booking at <strong>${escapeHtml(p.businessName)}</strong>.`,
          `<strong>${escapeHtml(p.serviceName)}</strong> with ${escapeHtml(p.therapist)}<br>${escapeHtml(p.when)}<br>${escapeHtml(place)}`,
        ],
        { cta: { href: p.bookingUrl, label: 'View your booking' } },
      ),
    };
  },

  'portal.booking_rescheduled': (p) => {
    const place = p.address ? `${p.branchName}, ${p.address}` : p.branchName;
    const now = `${p.when} with ${p.therapist}`;
    const was = `${p.previousWhen} with ${p.previousTherapist}`;
    return {
      subject: `Booking changed: ${p.serviceName} at ${p.businessName}`,
      text: `Hi ${p.name},\n\nYour booking was changed.\n\nNew: ${now}\nWas: ${was}\n\n${p.serviceName}\n${place}\n\nDetails: ${p.bookingUrl}`,
      html: layout(
        'Booking changed',
        [
          `Hi ${escapeHtml(p.name)},`,
          `Your booking at <strong>${escapeHtml(p.businessName)}</strong> was changed.`,
          `<strong>${escapeHtml(now)}</strong><br><span style="color:#8a7f77">was ${escapeHtml(was)}</span>`,
          `${escapeHtml(p.serviceName)}<br>${escapeHtml(place)}`,
        ],
        { cta: { href: p.bookingUrl, label: 'View your booking' } },
      ),
    };
  },

  'portal.booking_cancelled': (p) => {
    const refund = p.refundByBusiness
      ? `${p.businessName} will refund your payment directly.`
      : 'Nothing was charged.';
    const reason = p.reason ? `Reason: ${p.reason}` : null;
    return {
      subject: `Booking cancelled: ${p.serviceName} at ${p.businessName}`,
      text: `Hi ${p.name},\n\n${p.businessName} cancelled your booking.\n\n${p.serviceName} with ${p.therapist}\n${p.when}\n${reason ? `${reason}\n` : ''}\n${refund}\n\nDetails: ${p.bookingUrl}`,
      html: layout(
        'Booking cancelled',
        [
          `Hi ${escapeHtml(p.name)},`,
          `<strong>${escapeHtml(p.businessName)}</strong> cancelled your booking.`,
          `${escapeHtml(p.serviceName)} with ${escapeHtml(p.therapist)}<br>${escapeHtml(p.when)}`,
          ...(reason ? [escapeHtml(reason)] : []),
          escapeHtml(refund),
        ],
        { cta: { href: p.bookingUrl, label: 'View your booking' } },
      ),
    };
  },

  'admin.login_code': ({ name, code, expiresInMinutes }) => ({
    subject: `${code} is your Tempora Platform Admin code`,
    text: `Hi ${name},

Your Platform Admin code is ${code}. It expires in ${expiresInMinutes} minutes.

If you did not try to sign in, tell the team at once.`,
    html: layout(
      'Your Platform Admin code',
      [
        `Hi ${escapeHtml(name)},`,
        'Use this code to finish signing in to the Tempora Platform Admin:',
      ],
      {
        code,
        note: `It expires in ${expiresInMinutes} minutes. If you did not try to sign in, tell the team at once.`,
      },
    ),
  }),

  'console.tenant_suspended': ({ name, businessName, reason }) => ({
    subject: `${businessName} is suspended on Tempora`,
    text: `Hi ${name},

${businessName} has been suspended on Tempora.

Reason: ${reason}

Customers cannot book while it is suspended; existing bookings stay as they are. The Console stays open in read-only mode. Reply to this email to resolve it.`,
    html: layout('Business suspended', [
      `Hi ${escapeHtml(name)},`,
      `<strong>${escapeHtml(businessName)}</strong> has been suspended on Tempora.`,
      `Reason: ${escapeHtml(reason)}`,
      'Customers cannot book while it is suspended; existing bookings stay as they are. The Console stays open in read-only mode. Reply to this email to resolve it.',
    ]),
  }),

  'console.tenant_reactivated': ({ name, businessName, consoleUrl }) => ({
    subject: `${businessName} is active again on Tempora`,
    text: `Hi ${name},

${businessName} is active again: customers can book and the Console works as usual.

${consoleUrl}`,
    html: layout(
      'Business active again',
      [
        `Hi ${escapeHtml(name)},`,
        `<strong>${escapeHtml(businessName)}</strong> is active again: customers can book and the Console works as usual.`,
      ],
      { cta: { href: consoleUrl, label: 'Open the Console' } },
    ),
  }),

  'console.payment_needs_attention': ({ name, bookingId }) => ({
    subject: 'A payment needs your attention',
    text: `Hi ${name},\n\nA payment arrived for booking ${bookingId}, which was no longer waiting for payment (it expired or was cancelled). Please review it in the Console and refund the customer outside Tempora if needed.`,
    html: layout('A payment needs your attention', [
      `Hi ${escapeHtml(name)},`,
      `A payment arrived for booking <code>${escapeHtml(bookingId)}</code>, which was no longer waiting for payment (it expired or was cancelled).`,
      'Please review it in the Console and refund the customer outside Tempora if needed.',
    ]),
  }),

  'console.invitation': ({ businessName, inviterName, role, branchName, acceptUrl, expiresInDays }) => {
    const place = branchName ? `${role} at ${branchName}` : role;
    return {
      subject: `${inviterName} invited you to ${businessName} on Tempora`,
      text: `${inviterName} invited you to join ${businessName} as ${place}.

Accept the invitation (valid for ${expiresInDays} days):
${acceptUrl}

If you were not expecting this, ignore this email.`,
      html: layout(
        `Join ${businessName}`,
        [
          `${escapeHtml(inviterName)} invited you to join <strong>${escapeHtml(businessName)}</strong> as ${escapeHtml(place)}.`,
        ],
        {
          cta: { href: acceptUrl, label: 'Accept the invitation' },
          note: `This invitation is valid for ${expiresInDays} days. If you were not expecting this, you can ignore this email.`,
        },
      ),
    };
  },
};

export function isKnownTemplate(template: string): template is EmailTemplate {
  return Object.hasOwn(RENDERERS, template);
}

export function renderEmail<T extends EmailTemplate>(
  template: T,
  payload: EmailPayloads[T],
): RenderedEmail {
  return (RENDERERS[template] as Renderer<T>)(payload);
}
