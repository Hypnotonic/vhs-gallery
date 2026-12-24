import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport } from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly config: ConfigService) {}

  async sendPasswordLink(email: string, token: string): Promise<void> {
    const client =
      this.config.get<string>('CLIENT_URL') ?? 'http://localhost:3000';
    const link = `${client}/reset?token=${token}`;
    const smtp = this.config.get<string>('SMTP_URL');

    if (!smtp) {
      if (process.env.NODE_ENV === 'production') {
        this.logger.error('SMTP_URL is not set, the email was not sent');
      } else {
        this.logger.warn(`SMTP_URL is not set. Password link: ${link}`);
      }
      return;
    }
    await createTransport(smtp).sendMail({
      from: this.config.get<string>('MAIL_FROM') ?? 'VHS Gallery',
      to: email,
      subject: 'A new password for your shelf',
      text: [
        'Somebody asked for a new password for your VHS Gallery shelf.',
        `Choose it here, the link works for one hour:\n${link}`,
        'If it was not you, just ignore this email.',
      ].join('\n\n'),
    });
  }
}
