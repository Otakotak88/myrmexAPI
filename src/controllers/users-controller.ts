import { Request, Response } from "express";

import { z } from "zod"
import { hash } from "bcrypt"

import { AppError } from "@/utils/app-error";
import { prisma } from "@/database/prisma";

class UsersController{
    async create(request: Request, response: Response){
        const bodySchema = z.object({
            name: z.string().trim().min(3),
            password: z.string().trim().min(6),
            email: z.email(),
            role: z.enum(["Student", "Professor"])
        })

        const { name, password, email, role } = bodySchema.parse(request.body)
        
        const hashedPassword = await hash(password, 8)

        const userWithSameEmail = await prisma.user.findFirst({
            where: {
                email
            }
        })

        if(userWithSameEmail){
            throw new AppError("User with same email already exists")
        }

        const user = await prisma.user.create({
            data: {
                name, 
                password: hashedPassword,
                email,
                role
            }
        })

        const { password: _, ...userWithoutPassword } = user
        
        return response.status(201).json({ user: userWithoutPassword })
    }
}

export { UsersController }