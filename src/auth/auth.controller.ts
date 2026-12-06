import { Body, Controller, Get, Header, Post, Query } from '@nestjs/common';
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

  @Post('verify-email')
  async verify(@Query('token') token: string){
    return  this.authService.verify(token)
  }
}
