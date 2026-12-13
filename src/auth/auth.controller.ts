import { Body, Controller, Get, Header, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { Mailer } from '@nestjs/mail';
import type { Response, Request } from 'express';
import { LoginDto } from './dto/login.dto.js';
import { GetCurrentUser } from './decorators/get-current.decorator.js';
import type { User } from '../generated/prisma/client.js';
import { AccessGuard } from './guards/jwt-access.guard.js';
import { SkipThrottle, Throttle } from '@nestjs/throttler';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService,
    private readonly mailer: Mailer
  ) {}

  @Throttle({default: {ttl: 60_000, limit: 3}})
  @Post('register')
  async register(@Body() dto: RegisterDto){
    return await this.authService.register(dto)
  }

  @Post('verify-email')
  async verify(@Query('token') token: string){
    return  this.authService.verify(token)
  }

  @Throttle({default: {ttl: 60_000, limit: 5}})
  @Post('login')
  async login(@Res({passthrough: true}) res: Response, @Body() dto: LoginDto){
    return await this.authService.login(res, dto)
  }

  @SkipThrottle()
  @Get('health')
  health() {
    return { status: 'ok' };
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res({passthrough: true}) res: Response){
    return await this.authService.refresh(req, res)
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({passthrough: true}) res: Response){
    return await this.authService.logout(req, res)
  }

  @Throttle({default: {ttl: 60_000, limit: 5}})
  @UseGuards(AccessGuard)
  @Get('/me')
  getMe(@GetCurrentUser() user: User){
    return user
  }

  @Throttle({default: {ttl: 60_000, limit: 5}})
  @Post('forgot-password')
  async forgotPassword(@Body() dto: ForgotPasswordDto){
    return await this.authService.forgotPassword(dto)
  }

  @Throttle({default: {ttl: 60_000, limit: 5}})
  @Post('reset-password')
  async resetPassword(@Res({ passthrough: true }) res:Response,@Body() dto: ResetPasswordDto){ // с passthrough @Res() используется только для cookie
    return await this.authService.resetPassword(res, dto)
  }
}
