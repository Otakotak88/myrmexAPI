import { Request, Response, NextFunction } from "express"

import { AppError } from "@/utils/app-error"
import { verify } from "jsonwebtoken"
import { env } from "@/env"

interface TokenPayload {
    sub: string
    role: string
}

function ensureAuthenticated(request: Request, response: Response, next: NextFunction){
    const authHeader = request.headers.authorization

    if(!authHeader){
        throw new AppError("Unauthorized", 401)
    }

    const [ , token ] = authHeader?.split(" ")

    const secret = env.JWT_SECRET

    const { role, sub } = verify(token, secret) as TokenPayload

    request.user = {
        id: sub,
        role
    }
    
    next()
}

export { ensureAuthenticated }