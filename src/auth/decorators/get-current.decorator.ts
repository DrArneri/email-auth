import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import type { User } from "../../generated/prisma/client.js";
import type { Request } from "express";

export const GetCurrentUser =  createParamDecorator(
    (data: keyof User, ctx: ExecutionContext ) => {
        const request = ctx.switchToHttp().getRequest() as Request;

        const user = request.user as User;

        return data ? user![data] : user
    }
)