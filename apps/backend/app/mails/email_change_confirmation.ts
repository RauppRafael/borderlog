import { BaseMail } from '@adonisjs/mail'

interface Recipient {
  newEmail: string
  currentEmail: string
  fullName: string | null
}

export default class EmailChangeConfirmation extends BaseMail {
  override subject = 'Confirm your new BorderLog email'

  constructor(
    private recipient: Recipient,
    private confirmUrl: string
  ) {
    super()
  }

  prepare() {
    const name = this.recipient.fullName ?? 'there'

    this.message.to(this.recipient.newEmail)
    this.message.replyTo('hi@borderlog.com', 'BorderLog')

    this.message.html(`
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1f2937;">
        <h1 style="font-size: 20px; margin: 0 0 16px;">Confirm your new email</h1>
        <p style="margin: 0 0 16px; line-height: 1.6;">Hi ${escapeHtml(name)},</p>
        <p style="margin: 0 0 16px; line-height: 1.6;">
          You asked to change the email on your BorderLog account from
          <strong>${escapeHtml(this.recipient.currentEmail)}</strong> to
          <strong>${escapeHtml(this.recipient.newEmail)}</strong>.
          Click below to confirm. The link is valid for the next hour.
        </p>
        <p style="margin: 24px 0;">
          <a href="${this.confirmUrl}" style="display: inline-block; padding: 12px 20px; background: #ea580c; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 500;">
            Confirm new email
          </a>
        </p>
        <p style="margin: 0 0 8px; color: #6b7280; font-size: 14px; line-height: 1.6;">
          If the button doesn't work, copy this link into your browser:<br>
          <span style="word-break: break-all;">${this.confirmUrl}</span>
        </p>
        <p style="margin: 24px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
          Didn't request this? Ignore this email and your address will stay the same.
        </p>
      </div>
    `)

    this.message.text(
      [
        `Hi ${name},`,
        '',
        `You asked to change your BorderLog email from ${this.recipient.currentEmail} to ${this.recipient.newEmail}.`,
        'Open the link below within the next hour to confirm:',
        '',
        this.confirmUrl,
        '',
        "Didn't request this? Ignore this email and your address will stay the same.",
      ].join('\n')
    )
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}
