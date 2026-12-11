import 'server-only';
import {env} from '@cwc/runtime';

type TicketReceipt = {
  name: string;
  ticket: string;
  model: string;
  subject: string;
  city: string;
  state: string;
};

type WorkspaceConfig = NodeJS.ProcessEnv & {
  EMAIL_ENABLED?: string;
  EMAIL_FROM?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REFRESH_TOKEN?: string;
};

const config = env as WorkspaceConfig;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function workspaceEmailConfigured() {
  return config.EMAIL_ENABLED === 'true'
    && Boolean(config.EMAIL_FROM && emailPattern.test(config.EMAIL_FROM))
    && Boolean(config.GOOGLE_CLIENT_ID && config.GOOGLE_CLIENT_SECRET && config.GOOGLE_REFRESH_TOKEN);
}

function cleanHeader(value: string) {
  return value.replace(/[\r\n]/g, ' ');
}

function base64Utf8(value: string) {
  const bytes = new TextEncoder().encode(value);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!);
}

export function ticketReceiptTemplate(ticket: TicketReceipt) {
  const name = ticket.name.trim() || 'there';
  const rows = [
    ['Ticket number', ticket.ticket],
    ['Product', ticket.model],
    ['Issue', ticket.subject],
    ['Service location', [ticket.city, ticket.state].filter(Boolean).join(', ') || 'Not provided'],
  ];
  const text = [
    `Dear ${name},`,
    '',
    'We have received your CWC support request. Our team will review it and contact you using the details provided.',
    '',
    ...rows.map(([label, value]) => `${label}: ${value}`),
    'Status: Received',
    '',
    'Please keep your ticket number and mention it whenever you contact us.',
    'CWC Service Support',
    'E-Compusell Limited',
    'Phone: 1800 212 7110',
    'Email: service@ecompusell.com',
  ].join('\n');
  const htmlRows = rows.map(([label, value]) => `<tr><td style="padding:8px 12px;color:#64748b;border-bottom:1px solid #e2e8f0">${escapeHtml(label)}</td><td style="padding:8px 12px;color:#172033;font-weight:600;border-bottom:1px solid #e2e8f0">${escapeHtml(value)}</td></tr>`).join('');
  const html = `<!doctype html><html><body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#172033"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#fff;border:1px solid #e2e8f0;border-radius:16px;overflow:hidden"><tr><td style="padding:24px 28px;background:#14263f;color:#fff"><div style="font-size:12px;letter-spacing:2px;color:#b9c9e2">CWC SERVICE SUPPORT</div><h1 style="font-size:24px;margin:12px 0 0">We’ve received your request</h1></td></tr><tr><td style="padding:26px 28px"><p style="margin:0 0 12px">Dear ${escapeHtml(name)},</p><p style="margin:0 0 20px;color:#475569;line-height:1.6">Our team will review your support request and contact you using the details provided. Your ticket number is below.</p><div style="padding:16px;background:#eff6ff;border-radius:12px;text-align:center;color:#155eef;font-size:24px;font-weight:700;letter-spacing:1px">${escapeHtml(ticket.ticket)}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin-top:18px">${htmlRows}<tr><td style="padding:8px 12px;color:#64748b">Status</td><td style="padding:8px 12px;color:#172033;font-weight:600">Received</td></tr></table><p style="margin:22px 0 0;color:#475569;line-height:1.6">Please keep your ticket number and mention it whenever you contact us.</p></td></tr><tr><td style="padding:18px 28px;background:#f8fafc;color:#64748b;font-size:13px;line-height:1.7">CWC Service Support · E-Compusell Limited<br/>Phone: <a href="tel:18002127110" style="color:#155eef">1800 212 7110</a> · <a href="mailto:service@ecompusell.com" style="color:#155eef">service@ecompusell.com</a></td></tr></table></td></tr></table></body></html>`;
  return {subject: `CWC support ticket ${ticket.ticket} received`, text, html};
}

export async function sendTicketReceipt(ticket: TicketReceipt, to: string, bcc?: string) {
  if (config.EMAIL_ENABLED !== 'true') return 'not_configured' as const;
  if (!workspaceEmailConfigured() || !emailPattern.test(to)) return 'not_configured' as const;

  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({
        client_id: config.GOOGLE_CLIENT_ID!,
        client_secret: config.GOOGLE_CLIENT_SECRET!,
        refresh_token: config.GOOGLE_REFRESH_TOKEN!,
        grant_type: 'refresh_token',
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    if (!tokenResponse.ok) return 'failed' as const;
    const token = await tokenResponse.json() as {access_token?: string};
    if (!token.access_token) return 'failed' as const;

    const boundary = `cwc_${crypto.randomUUID().replaceAll('-', '')}`;
    const mail = ticketReceiptTemplate(ticket);
    const recipients = [`To: ${cleanHeader(to)}`];
    if (bcc && emailPattern.test(bcc) && bcc.toLowerCase() !== to.toLowerCase()) recipients.push(`Bcc: ${cleanHeader(bcc)}`);
    const rawMessage = [
      `From: ${cleanHeader(config.EMAIL_FROM!)}`,
      ...recipients,
      `Subject: =?UTF-8?B?${base64Utf8(mail.subject)}?=`,
      `Message-ID: <${crypto.randomUUID()}@ecompusell.com>`,
      'X-CWC-Service-Hub: customer-ticket-receipt',
      'MIME-Version: 1.0',
      `Content-Type: multipart/alternative; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      base64Utf8(mail.text),
      `--${boundary}`,
      'Content-Type: text/html; charset=UTF-8',
      'Content-Transfer-Encoding: base64',
      '',
      base64Utf8(mail.html),
      `--${boundary}--`,
      '',
    ].join('\r\n');
    const raw = base64Utf8(rawMessage).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/g, '');
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
      method: 'POST',
      headers: {Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json'},
      body: JSON.stringify({raw}),
      redirect: 'error',
      signal: AbortSignal.timeout(10000),
    });
    return response.ok ? 'accepted' as const : 'failed' as const;
  } catch {
    console.warn('CWC ticket acknowledgement delivery failed');
    return 'failed' as const;
  }
}
