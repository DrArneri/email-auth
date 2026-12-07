import { createHash, randomBytes } from "crypto"

export function hashTokenGenerator(){
    return randomBytes(32).toString('hex')
}

export function createTokenHash(token: string){
    return createHash('sha256').update(token).digest('hex')
}