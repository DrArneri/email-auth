import { Module } from '@nestjs/common';
import { EmailService } from './email.service.js';
import { FileMailTransport, FileTemplateEngine, MailModule } from '@nestjs/mail';
import { join } from 'path';
import { VerificationMail } from './mails/verification.mail.js';

@Module({
  imports: [
     MailModule.forRoot({
      transport: new FileMailTransport({directory: 'var/mail'}),
      templates: new FileTemplateEngine({
        dir: join(import.meta.dirname, 'templates'),
        layout: 'layout',
        cache: process.env.NODE_ENV === 'production'
      }),
      from: 'Email-auth <no-reply@example.com>'
        
    })
  ],
  providers: [EmailService, VerificationMail],
  exports: [EmailService]
})
export class EmailModule {}
