import { Request, Response } from "express";

import { prisma } from "@/database/prisma";
import { z } from "zod"
import { AppError } from "@/utils/app-error";
import { compare } from "bcrypt"
import { sign } from "jsonwebtoken";

import { authConfig } from "@/config/auth";
import { env } from "@/env";

class SessionsController{
    async create(request: Request, response: Response){
        const bodySchema = z.object({
            email: z.email(),
            password: z.string().trim().min(6)
        })

        const { email, password } = bodySchema.parse(request.body)

        const user = await prisma.user.findFirst({
            where: {
                email
            }
        })

        if(!user){
            throw new AppError("Email e/ou senha incorretos")
        }

        if(!await compare(password, user.password)){
            throw new AppError("Email e/ou senha incorretos")
        }

        const { expiresIn } = authConfig.jwt
        const secret = env.JWT_SECRET

        const token = sign(
            {
                role: user.role
            }, 
            secret, 
            {
                subject: user.id,
                expiresIn
            }
        )

        const { password: _, ...userWithoutPassword } = user

        return response.status(201).json({ token, user: userWithoutPassword })
    }
}

export { SessionsController }