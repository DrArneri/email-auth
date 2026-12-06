import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ConfigService } from '@nestjs/config';
import { RegisterDto } from './dto/register.dto.js';
import { hash } from 'argon2';

@Injectable()
export class AuthService {
    constructor(
        private readonly prismaService: PrismaService,
        private readonly configService: ConfigService
    ){}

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
                emailVerified: false
            }
        })

        return user
    }

    private generateTokens(){
        
    }
}
