import { Injectable } from "@nestjs/common"
import { Mailable } from "@nestjs/mail"
import { PasswordResetData } from "../interfaces/password-reset.interface.js"
import { ConfigService } from "@nestjs/config"

@Injectable()
export class ResetPasswordMail implements Mailable<PasswordResetData>{
    private readonly CLIENT_DOMAIN: string
    private readonly APP_NAME: string
    constructor(
        private readonly configService: ConfigService
    ){
        this.CLIENT_DOMAIN = configService.getOrThrow<string>('CLIENT_DOMAIN')
        this.APP_NAME = configService.getOrThrow<string>('APP_NAME')
    }

    render({name, token, appName}:PasswordResetData){
        return {
            subject: 'Смена пароля', //тема письма
            template: 'reset-password',
            context: {
                name,
                url: `${this.CLIENT_DOMAIN}/auth/reset-password?token=${token}`, // ссылка ведёт на страницу на клиенте с формой для отправки нового пароля
                appName: this.APP_NAME
            }
         }
    }
}