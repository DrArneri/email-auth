import { Body, Controller, Get, Header, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { Mailer } from '@nestjs/mail';
import { VerificationMail } from '../email/mails/verification.mail.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService,
    private readonly mailer: Mailer
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterDto){
    return await this.authService.register(dto)
  }

  @Get('welcome')
  @Header('content-type', 'text/html; charset=utf-8')
  async welcome() {
    const message = await this.mailer.render(VerificationMail, {
      data: { name: 'Aidar', token: 'test' },
    });
    return message.html;
  }
}
