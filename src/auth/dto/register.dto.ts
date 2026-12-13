import {IsEmail, IsNotEmpty, IsString, MaxLength, MinLength} from 'class-validator'

export class RegisterDto {
    @IsNotEmpty({message: 'Name should have at least 2 letters'})
    @IsString({message: 'Name should be a string!'})
    @MaxLength(64, {message: 'Name should not have more than 64 letters'})
    @MinLength(2, {message: 'Name should have at least 2 letters'})
    name: string

    @IsEmail()
    @IsString({message: 'Email should be a string!'})
    @MaxLength(64)
    email: string

    @IsString({message: 'Password should be a string!'})
    @MaxLength(16)
    @MinLength(8)
    password: string
}