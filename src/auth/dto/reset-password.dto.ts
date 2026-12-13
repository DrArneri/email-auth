import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

export class ResetPasswordDto{
    @IsString()
    @IsNotEmpty()
    token: string;

    @IsString({message: 'Password should be a string!'})
    @MaxLength(16)
    @MinLength(8)
    password: string
}

