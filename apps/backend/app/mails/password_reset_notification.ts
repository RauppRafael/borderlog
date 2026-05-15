import { BaseMail } from '@adonisjs/mail'

interface Recipient {
  email: string
  fullName: string | null
}

export default class PasswordResetNotification extends BaseMail {
  override subject = 'Reset your BorderLog password'

  constructor(
    private recipient: Recipient,
    private resetUrl: string
  ) {
    super()
  }

  prepare() {
    const name = this.recipient.fullName ?? 'there'

    this.message.to(this.recipient.email)
    this.message.replyTo('hi@borderlog.com', 'BorderLog')

    this.message.html(`
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1f2937;">
        <h1 style="font-size: 20px; margin: 0 0 16px;">Reset your password</h1>
        <p style="margin: 0 0 16px; line-height: 1.6;">Hi ${escapeHtml(name)},</p>
        <p style="margin: 0 0 16px; line-height: 1.6;">
          Someone (hopefully you) asked to reset the password on your BorderLog account.
          Click the button below to set a new one. The link is valid for the next hour.
        </p>
        <p style="margin: 24px 0;">
          <a href="${this.resetUrl}" style="display: inline-block; padding: 12px 20px; background: #ea580c; color: #fff; text-decoration: none; border-radius: 6px; font-weight: 500;">
            Reset password
          </a>
        </p>
        <p style="margin: 0 0 8px; color: #6b7280; font-size: 14px; line-height: 1.6;">
          If the button doesn't work, copy this link into your browser:<br>
          <span style="word-break: break-all;">${this.resetUrl}</span>
        </p>
        <p style="margin: 24px 0 0; color: #6b7280; font-size: 14px; line-height: 1.6;">
          Didn't request this? You can safely ignore this email — your password won't change.
        </p>
      </div>
    `)

    this.message.text(
      [
        `Hi ${name},`,
        '',
        'Someone (hopefully you) asked to reset the password on your BorderLog account.',
        'Open the link below within the next hour to set a new one:',
        '',
        this.resetUrl,
        '',
        "Didn't request this? You can safely ignore this email — your password won't change.",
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
