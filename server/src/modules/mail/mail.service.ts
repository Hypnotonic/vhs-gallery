import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  /** Whether there is a mail server to send emails with. */
  get ready(): boolean {
    return !!this.config.get<string>('SMTP_URL');
  }

  /** Mail servers want an address, so without one it is the login there. */
  private get from(): string {
    const from = this.config.get<string>('MAIL_FROM') || 'VHS Gallery';
    if (from.includes('@')) return from;
    const { username } = new URL(this.config.getOrThrow<string>('SMTP_URL'));
    return `${from} <${decodeURIComponent(username)}>`;
  }

  async sendPasswordLink(email: string, token: string): Promise<void> {
    const client =
      this.config.get<string>('CLIENT_URL') ?? 'http://localhost:3000';
    const link = `${client}/reset?token=${token}`;

    if (!this.ready) {
      if (process.env.NODE_ENV === 'production') {
        this.logger.error('SMTP_URL is not set, the email was not sent');
      } else {
        this.logger.warn(`SMTP_URL is not set. Password link: ${link}`);
      }
      return;
    }
    await this.send(
      email,
      'A new password for your shelf',
      [
        'Somebody asked for a new password for your VHS Gallery shelf.',
        `Choose it here, the link works for one hour:\n${link}`,
        'If it was not you, just ignore this email.',
      ].join('\n\n'),
    );
  }

  /** Plain text only, so nothing in it can turn into markup. */
  async send(to: string, subject: string, text: string): Promise<void> {
    await createTransport(this.config.getOrThrow<string>('SMTP_URL')).sendMail({
      from: this.from,
      to,
      subject,
      text,
    });
  }
}
