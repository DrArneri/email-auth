import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from './dto/register.dto.js';
import { hash } from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { Mailer } from '@nestjs/mail';
import ms, { StringValue } from 'ms'
import { VerificationMail } from '../email/mails/verification.mail.js';

@Injectable()
export class AuthService {
    EMAIL_VERIFICATION_TTL: string

    constructor(
        private readonly prismaService: PrismaService,
        private readonly configService: ConfigService,
        private readonly mailer: Mailer
    ){
        this.EMAIL_VERIFICATION_TTL=configService.getOrThrow<string>('EMAIL_VERIFICATION_TTL')
    }

    async register(dto: RegisterDto){
        const {name, email, password} = dto

        const existingUser = await this.prismaService.user.findUnique({
            where: {email}
        })

        if (existingUser){
            throw new ConflictException('The user with this email has already registered!')
        }

        const user = await this.prismaService.user.create({
            data: {
                email,
                name,
                password: await hash(password),
                emailVerified: false,
            }
        })

        const token = this.emailTokenGenerator()

        const emailToken = await this.prismaService.emailVerificationToken.create({
            data: {
                userId: user.id,
                tokenHash: this.emailHashToken(token),
                expiresAt: new Date(Date.now() + ms(this.EMAIL_VERIFICATION_TTL as StringValue))
            }
        })

        this.mailer.send(VerificationMail, {
            to: {name, address: email},
            data: {name, token: token}
        })
        
        return token
    }

    async verify(token: string){
        if (!token){
            throw new BadRequestException('Token is reqiured!')
        }

        const record = await this.prismaService.emailVerificationToken.findUnique({
            where: {tokenHash: this.emailHashToken(token)}
        })

        if (!record || record.expiresAt < new Date()){
            throw new BadRequestException('Invalid or expired token!')
        }

        await this.prismaService.user.update({
            where: {id: record.userId},
            data: {emailVerified: true}
        })

        this.prismaService.emailVerificationToken.delete({
            where: {id: record.id}
        })


        return 'Email verified!'
    }


    private emailTokenGenerator = () => {
        return randomBytes(32).toString('hex')
    }

    private emailHashToken = (token: string) => {
        return createHash('sha256').update(token).digest('hex')
    }
}
