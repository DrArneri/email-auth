import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import {ConfigModule} from '@nestjs/config'
import { EmailModule } from './email/email.module.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
@Module({
  imports: [AuthModule,
    PrismaModule, 
    ThrottlerModule.forRoot([{ttl: 60_000, limit: 100}]),
    ConfigModule.forRoot({isGlobal: true}),
    EmailModule,
  ],
  controllers: [AppController],
  providers: [AppService, {provide: APP_GUARD, useClass: ThrottlerGuard}],
})
export class AppModule {}
