import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailerSend, EmailParams, Sender, Recipient } from 'mailersend';

@Injectable()
export class MailService {
  constructor(private configService: ConfigService) {}

  async sendInvitationEmail(
    email: string,
    token: string,
    workspaceName: string,
    invitedByName: string,
  ): Promise<void> {
    const baseUrl =
      this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    const responseUrl = `${baseUrl}/invitations/respond?token=${token}`;

    const mailerSend = new MailerSend({
      apiKey: this.configService.get<string>('MAILERSEND_API_KEY') || '',
    });

    const sentFrom = new Sender(
      this.configService.get<string>('MAIL_FROM') || 'noreply@example.com',
      this.configService.get<string>('MAIL_FROM_NAME') || 'Team',
    );

    const recipients = [new Recipient(email)];

    const emailParams = new EmailParams()
      .setFrom(sentFrom)
      .setTo(recipients)
      .setSubject(`Invitation to join workspace "${workspaceName}"`)
      .setHtml(`<h2>You're invited!</h2>
        <p>Hello,</p>
        <p>You have been invited by <strong>${invitedByName}</strong> to join the workspace <strong>${workspaceName}</strong>.</p>
        <p>
          <a href="${responseUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
            Accept Invitation
          </a>
        </p>
        <p>Or copy and paste this link: ${responseUrl}</p>
        <p>This invitation will expire in 7 days.</p>
        <p>Best regards,<br>The Team</p>`).setText(`You're invited!
        
        Hello,
        
        You have been invited by ${invitedByName} to join the workspace "${workspaceName}".
        
        Click the link below to respond to this invitation:
        ${responseUrl}
        
        This invitation will expire in 7 days.
        
        Best regards,
        The Team`);

    try {
      await mailerSend.email.send(emailParams);
      console.log(`Invitation email sent to ${email}`);
    } catch (error) {
      console.error('Failed to send invitation email:', error);
      throw error;
    }
  }
}
