import { Mailable, MailContent, MailRenderContext, MailTemplateContent } from "@nestjs/mail";
import { VerificationData } from "../interfaces/verification.interface.js";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
@Injectable()
export class VerificationMail implements Mailable<VerificationData>{
    private readonly DOMAIN: string

    constructor(
        private readonly configService: ConfigService
    ){
        this.DOMAIN = configService.getOrThrow<string>('DOMAIN')
    }

    render({name, token}:VerificationData){
        return {
            subject: 'Подтверждение email', //тема письма
            template: 'verification',
            context: {
                name,
                url: `${this.DOMAIN}/auth/verify?token=${token}`
            }
         }
    }
}