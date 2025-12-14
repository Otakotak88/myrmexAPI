import { Request, Response } from "express";

import { z } from "zod"
import { hash } from "bcrypt"

import { AppError } from "@/utils/app-error";
import { prisma } from "@/database/prisma";

import { UserRole } from "@prisma/client";

class UsersController{
    async create(request: Request, response: Response){
        const bodySchema = z.object({
            name: z.string().trim().min(3),
            password: z.string().trim().min(6),
            email: z.email(),
            description: z.string().trim(),
            role: z.enum([ UserRole.Admin, UserRole.Professor, UserRole.Student ])
        })

        const { name, password, email, description, role } = bodySchema.parse(request.body)
        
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
                role,
                description
            }
        })

        const { password: _, ...userWithoutPassword } = user
        
        return response.status(201).json({ user: userWithoutPassword })
    }

    async update(request: Request, response: Response){
        const bodySchema = z.object({
            name: z.string().trim().min(3),
            password: z.string().trim().min(6),
            email: z.email(),
            description: z.string().trim().optional(),
            role: z.enum([ UserRole.Admin, UserRole.Professor, UserRole.Student ])
        })

        const { name, password, email, description, role } = bodySchema.parse(request.body)

        const user = await prisma.user.findUnique({
            where: {
                id: request.user?.id
            }
        })

        if(!user){
            throw new AppError("User not found", 404)
        }

        const hashedPassword = await hash(password, 8)

        const newUser = await prisma.user.update({
            where: {
                id: request.user?.id
            },
            data: {
                name,
                email,
                password: hashedPassword,
                role,
                description
            }
        })

        const { password: _, ...userWithoutPassword } = newUser
        
        return response.json({ user: userWithoutPassword })
    }
}

export { UsersController }