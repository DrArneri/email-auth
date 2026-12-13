import { IsEmail, IsString, MaxLength } from "class-validator";

export class ForgotPasswordDto{
    @IsEmail()
    @IsString({message: 'Email should be a string!'})
    @MaxLength(64)
    email: string
}