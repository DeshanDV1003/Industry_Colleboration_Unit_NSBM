/** A ready-to-send e-mail with a plain-text body and an HTML body that says the same thing. */
export interface EmailMessage {
  to: string
  toName: string
  subject: string
  textBody: string
  htmlBody: string
}

/** One item in an update or digest e-mail. */
export interface EmailItem {
  title: string
  body: string
  link: string | null
}

const Unit = 'NSBM Industry Collaboration Unit'
const Green = '#0B7A43'

/** HTML-encodes text the way .NET WebUtility.HtmlEncode does. */
export function htmlEncode(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

const E = htmlEncode

/**
 * Builds every e-mail the platform sends. Pure, so wording and links are unit tested. Text is HTML-encoded;
 * links always point at appBaseUrl, never at anything taken from user input.
 */
export const EmailTemplates = {
  updates(to: string, name: string, items: readonly EmailItem[], appBaseUrl: string): EmailMessage {
    const subject = items.length === 1 ? items[0].title : `${items.length} new updates from the Industry Collaboration Unit`
    const intro = items.length === 1 ? 'You have a new update:' : `You have ${items.length} new updates:`
    return build(to, name, subject, intro, items, appBaseUrl, 'You receive these because e-mail updates are on. Change this under My settings.')
  },

  weeklyDigest(to: string, name: string, unread: readonly EmailItem[], appBaseUrl: string): EmailMessage {
    const intro = unread.length === 0
      ? 'You are all caught up: no unread updates. Open the platform to see your week ahead.'
      : `You have ${unread.length} unread update${unread.length === 1 ? '' : 's'}. The most recent:`
    return build(to, name, 'Your week at the Industry Collaboration Unit', intro, unread.slice(0, 10), appBaseUrl,
      'You receive this weekly summary because it is on. Change this under My settings.')
  },

  /**
   * The reset link. Unlike other e-mails, the link carries a secret, so it is built from the trusted base URL and
   * never stored as a notification.
   */
  passwordReset(to: string, name: string, resetUrl: string, validMinutes: number): EmailMessage {
    const text = `Hello ${name},\n\nSomeone asked to reset the password for your ${Unit} account.\n\n`
      + `Choose a new password here (the link works once, for ${validMinutes} minutes):\n${resetUrl}\n\n`
      + 'If you did not ask for this, ignore this e-mail: your password stays the same.\n\n' + Unit
    const html = '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;color:#1f2937">'
      + `<div style="background:${Green};color:#fff;padding:14px 18px;font-weight:600">${E(Unit)}</div><div style="padding:18px">`
      + `<p>Hello ${E(name)},</p><p>Someone asked to reset the password for your account.</p>`
      + `<p><a href="${E(resetUrl)}" style="display:inline-block;background:${Green};color:#fff;padding:8px 14px;border-radius:6px;text-decoration:none">Choose a new password</a></p>`
      + `<p style="font-size:13px;color:#4b5563">The link works once, for ${validMinutes} minutes. If you did not ask for this, ignore this e-mail: your password stays the same.</p>`
      + '</div></div>'
    return { to, toName: name, subject: 'Reset your password', textBody: text, htmlBody: html }
  },

  test(to: string, name: string, appBaseUrl: string): EmailMessage {
    return build(to, name, 'Test e-mail from the Industry Collaboration Unit',
      "E-mail delivery is working. This message was sent from the platform's settings page.", [], appBaseUrl, null)
  },
}

function build(to: string, name: string, subject: string, intro: string, items: readonly EmailItem[], appBaseUrl: string, footer: string | null): EmailMessage {
  const baseUrl = appBaseUrl.replace(/\/+$/, '')
  const url = (link: string | null) => (link && link.length > 0 && link.startsWith('/') ? baseUrl + link : baseUrl + '/notifications')
  const nl = '\n'
  let text = `Hello ${name},${nl}${nl}${intro}${nl}${nl}`
  for (const item of items) text += `• ${item.title}${nl}  ${item.body}${nl}  ${url(item.link)}${nl}${nl}`
  text += `Open the platform: ${baseUrl}/notifications${nl}${nl}${Unit}${nl}`
  if (footer !== null) text += `${nl}${footer}${nl}`

  let html = '<div style="font-family:Segoe UI,Arial,sans-serif;max-width:560px;color:#1f2937">'
    + `<div style="background:${Green};color:#fff;padding:14px 18px;font-weight:600">${E(Unit)}</div>`
    + '<div style="padding:18px">'
    + `<p>Hello ${E(name)},</p><p>${E(intro)}</p>`
  for (const item of items) {
    html += '<div style="border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;margin:8px 0">'
      + `<a href="${E(url(item.link))}" style="color:${Green};font-weight:600;text-decoration:none">${E(item.title)}</a>`
      + `<div style="font-size:14px;color:#4b5563;margin-top:4px">${E(item.body)}</div></div>`
  }
  html += `<p><a href="${E(baseUrl + '/notifications')}" style="display:inline-block;background:${Green};color:#fff;padding:8px 14px;border-radius:6px;text-decoration:none">Open the platform</a></p>`
  if (footer !== null) html += `<p style="font-size:12px;color:#6b7280">${E(footer)}</p>`
  html += '</div></div>'
  return { to, toName: name, subject, textBody: text, htmlBody: html }
}
