import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class LoginDto {
    @IsString({message: 'Email должен быть строкой'})
    @IsNotEmpty()
    @IsEmail({}, {message: 'Email должен быть корректным!'})
    email: string

    @IsString({message: 'Пароль должен быть строкой'})
    @IsNotEmpty({message: 'Пароль обязателен для заполнения'})
    @MinLength(8, {message: 'Пароль не должен быть короче 6 символов'})
    @MaxLength(16, {message: 'Пароль не должен быть длиннее 16 символов'})
    password: string
}