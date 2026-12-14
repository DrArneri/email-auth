import { BadRequestException, ConflictException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from './dto/register.dto.js';
import { hash, verify } from 'argon2';
import { Mailer } from '@nestjs/mail';
import ms, { StringValue } from 'ms'
import { VerificationMail } from '../email/mails/verification.mail.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtPayload } from './interfaces/jwt.payload.js';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { Response, Request } from 'express';
import { isDev } from './utils/is-dev.util.js';
import { hashTokenGenerator, createTokenHash } from './utils/tokenHashGenerator.util.js';
import { ResetPasswordMail } from '../email/mails/password-reset.mail.js';
import { ResetPasswordDto } from './dto/reset-password.dto.js';
import { ForgotPasswordDto } from './dto/forgot-password.dto.js';


@Injectable()
export class AuthService {

    EMAIL_VERIFICATION_TTL: string
    JWT_ACCESS_TOKEN_TTL: string
    JWT_REFRESH_TOKEN_TTL: string
    JWT_ACCESS_SECRET: string
    JWT_REFRESH_SECRET: string
    DOMAIN: string
    COOKIE_DOMAIN:string
    APP_NAME: string
    PASSWORD_RESET_TTL: string
    constructor(
        private readonly prismaService: PrismaService,
        private readonly configService: ConfigService,
        private readonly mailer: Mailer,
        private readonly jwtService: JwtService

    ){
        this.EMAIL_VERIFICATION_TTL=configService.getOrThrow<string>('EMAIL_VERIFICATION_TTL')
        this.JWT_ACCESS_TOKEN_TTL=configService.getOrThrow<string>('JWT_ACCESS_TOKEN_TTL')
        this.JWT_REFRESH_TOKEN_TTL=configService.getOrThrow<string>('JWT_REFRESH_TOKEN_TTL')
        this.JWT_ACCESS_SECRET=configService.getOrThrow<string>('JWT_ACCESS_SECRET')
        this.JWT_REFRESH_SECRET=configService.getOrThrow<string>('JWT_REFRESH_SECRET')
        this.DOMAIN=configService.getOrThrow<string>('DOMAIN')
        this.COOKIE_DOMAIN=configService.getOrThrow<string>('COOKIE_DOMAIN')
        this.APP_NAME = configService.getOrThrow<string>('APP_NAME')
        this.PASSWORD_RESET_TTL = configService.getOrThrow<string>('PASSWORD_RESET_TTL')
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

        const token = hashTokenGenerator()

        const emailToken = await this.prismaService.emailVerificationToken.create({
            data: {
                userId: user.id,
                tokenHash: createTokenHash(token),
                expiresAt: new Date(Date.now() + ms(this.EMAIL_VERIFICATION_TTL as StringValue))
            }
        })

        await this.mailer.send(VerificationMail, {
            to: {name, address: email},
            data: {name, token: token, appName: this.APP_NAME}
        })
    }

    async verify(token: string){
        if (!token){
            throw new BadRequestException('Token is reqiured!')
        }

        await this.prismaService.$transaction(async (tx) => {

            const record = await tx.emailVerificationToken.findUnique({
                where: {tokenHash: createTokenHash(token)}
            })

            if (!record || record.expiresAt < new Date()){
                throw new BadRequestException('Invalid or expired token!')
            }

            const {count} =  await tx.emailVerificationToken.deleteMany({
                where: {id: record.id, expiresAt: {gt: new Date()}}
            })

            if (count === 0) {
                throw new BadRequestException('Invalid or expired token!');
            }

            const user = await tx.user.update({
                where: {id: record.userId},
                data: {emailVerified: true}
            })
        })
        
    }

    async login(res: Response, dto: LoginDto){
        const {email, password} = dto

        const user = await this.prismaService.user.findUnique({
            where: {email},
            select: {emailVerified: true, password: true, id: true}
        })

        if(!user || !(await verify(user.password, password))){
            throw new UnauthorizedException('Wrong credentials!')
        }

        if(!user.emailVerified){
            throw new UnauthorizedException('Email is not verified!')
        }

        return await this.auth(res, user.id)
    }

    async logout(req: Request, res: Response){
        const refreshToken = req.cookies['refreshToken']

        if(refreshToken){
            await this.prismaService.refreshToken.deleteMany({
                where:{
                    tokenHash: createTokenHash(refreshToken),
                }
            })
        }

        res.clearCookie('refreshToken', {domain: this.COOKIE_DOMAIN})

    }

    async forgotPassword(dto: ForgotPasswordDto){
        const {email} = dto

        const user = await this.prismaService.user.findUnique({
            where: {email},
        })

        if(!user){
             return {
                message: 'If an account with this email exists, a password reset link has been sent.',
            };
        }

        const token = hashTokenGenerator()

        const data = {
            tokenHash: createTokenHash(token),
            expiresAt: new Date(Date.now() + ms(this.PASSWORD_RESET_TTL as StringValue))
        }

        const passwordToken = await this.prismaService.passwordResetToken.upsert({
            where: {userId: user.id},
            create: {
                userId: user.id,
                ...data
            },
            update: data
        })

        await this.mailer.send(ResetPasswordMail, {
            to: {name: user.name, address: email},
            data: {name: user.name, token: token, appName: this.APP_NAME}
        })

        return {
            message: 'If an account with this email exists, a password reset link has been sent.',
        };
    }

    async resetPassword(res: Response, dto: ResetPasswordDto){
        const {token, password} = dto
        
        if (!token){
            throw new BadRequestException('Token is reqiured!')
        }

        const record = await this.prismaService.passwordResetToken.findUnique({
            where: {tokenHash: createTokenHash(token)}
        })

        if (!record || record.expiresAt < new Date()){
            throw new BadRequestException('Invalid or expired token!')
        }

        const hashedPassword = await hash(password)

        await this.prismaService.$transaction(async (tx) => {
            const {count} = await tx.passwordResetToken.deleteMany({
                where: {id: record.id}
            })

            if (count === 0){
                throw new BadRequestException('Invalid or expired token!')
            }

            await tx.passwordResetToken.deleteMany({
                where: { userId: record.userId },
            })

            await tx.user.update({
                where: {id: record.userId},
                data: {password: hashedPassword}
            })

            await tx.refreshToken.deleteMany({
                where: {userId: record.userId}
            })
        })
        
        res.clearCookie('refreshToken')

        return { message: 'Password updated' }
    }

    async refresh(req: Request, res: Response){
        const refreshToken = req.cookies['refreshToken']

        if (!refreshToken) {
            throw new UnauthorizedException('User is not authorized!')
        }
    
        let payload: JwtPayload

        try {
            payload = await this.jwtService.verifyAsync(refreshToken, {
                secret: this.JWT_REFRESH_SECRET,
                algorithms: ['HS256'],
            })

              const user = await this.prismaService.user.findUnique({
                where: {id: payload.sub, emailVerified: true}
            })

            if (!user) {
                throw new UnauthorizedException('User is not authorized!')
            }


        } catch(e){
            throw new UnauthorizedException('User is not authorized')
        }
        
        const refreshTokenHash = await this.prismaService.refreshToken.findUnique({
            where: {tokenHash: createTokenHash(refreshToken)}
        })

        if (!refreshTokenHash || refreshTokenHash.expiresAt < new Date()){
            throw new UnauthorizedException('Invalid or expired token!')
        }

        const {count} = await this.prismaService.refreshToken.deleteMany({
            where: {tokenHash: createTokenHash(refreshToken),
                    userId: payload.sub,
                    expiresAt: {gt: new Date()}
                }
        })  // проверяем и отзываем старый refresh-токен и реалиузем ротацию.
            // deleteMany вместо findUnique + delete - при параллельных запросах

        if(count === 0){
            throw new UnauthorizedException('User is not authorized')
        }
        
        return await this.auth(res, payload.sub)
    }

    private async auth(res: Response, id: string){
        const {accessToken, refreshToken} = await this.generateJwtTokens(id)

        await this.prismaService.refreshToken.create({
            data: {
                userId: id,
                tokenHash: createTokenHash(refreshToken),
                expiresAt: new Date(Date.now() + ms(this.JWT_REFRESH_TOKEN_TTL as StringValue))
            }
        })

        try {
            this.saveCookies(res, refreshToken, new Date(Date.now() + ms(this.JWT_REFRESH_TOKEN_TTL as StringValue)))
        } catch(e){
            await this.prismaService.refreshToken.deleteMany({
                where: {tokenHash: createTokenHash(refreshToken)}
            })
        }

        
        return {accessToken}
    }


    private  generateJwtTokens = async (id: string) => {
        const payload:JwtPayload = {sub: id}
        
        const accessToken = await this.jwtService.signAsync(payload, {
            secret: this.JWT_ACCESS_SECRET,
            expiresIn: this.JWT_ACCESS_TOKEN_TTL as JwtSignOptions['expiresIn'] 
        })

        const refreshToken = await this.jwtService.signAsync(payload, {
            secret: this.JWT_REFRESH_SECRET,
            expiresIn: this.JWT_REFRESH_TOKEN_TTL as JwtSignOptions['expiresIn'] 
        })
        
        return {
            accessToken, 
            refreshToken
        }
    }

    private saveCookies(res: Response, value: string, expires: Date){
        res.cookie('refreshToken', value, {
            httpOnly: true,
            domain: this.COOKIE_DOMAIN,
            expires,
            secure: isDev(this.configService),
            sameSite: 'lax',
        })
    }

   async validate(id: string){
        const user = await this.prismaService.user.findUnique({
            where: {id},
            select: {id: true, name: true, email: true}
        })

        if(!user){
            throw new NotFoundException('User was not found')
        }

        return user
   }

   getMe(req: Request){
     return req.user
   }


}
