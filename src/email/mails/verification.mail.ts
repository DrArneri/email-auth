import { Mailable} from "@nestjs/mail";
import { VerificationData } from "../interfaces/verification.interface.js";
import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
@Injectable()
export class VerificationMail implements Mailable<VerificationData>{
    private readonly CLIENT_DOMAIN: string
    private readonly APP_NAME: string

    constructor(
        private readonly configService: ConfigService
    ){
        this.APP_NAME = configService.getOrThrow<string>('APP_NAME')
        this.CLIENT_DOMAIN = configService.getOrThrow<string>('CLIENT_DOMAIN')
    }

    render({name, token, appName}:VerificationData){
        return {
            subject: 'Подтверждение email', //тема письма
            template: 'verification',
            context: {
                name,
                url: `${this.CLIENT_DOMAIN}/auth/verify?token=${token}`,
                appName: this.APP_NAME
            }
         }
    }
}