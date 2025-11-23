import { Request, Response } from "express";

import { z } from "zod"
import { prisma } from "@/database/prisma";

import { AppError } from "@/utils/app-error";

class ProjectsController{
    async create(request: Request, response: Response){
        const bodySchema = z.object({
            name: z.string().min(3).trim(),
            description: z.string().min(20),
            members: z.array(z.uuid()).min(1)
        })

        const { name, description, members } = bodySchema.parse(request.body)

        // Check if any project has that same name
        const projectDuplicate = await prisma.project.findFirst({
            where: {
                name: {
                    contains: name,
                    mode: "insensitive"
                }
            }
        })

        if(projectDuplicate){
            throw new AppError("Project already exists")
        }

        const uniqueMembers: string[] = []

        for(let i in members){
            if(!uniqueMembers.includes(members[i])){
                uniqueMembers.push(members[i])
            }
        }

        // Checks if there are any duplicate member
        if(members.length !== uniqueMembers.length){
            throw new AppError("There cannot be any member duplicates")
        }

        // Checks the database for all the unique users
        const users = await prisma.user.findMany({
            where: {
                id: { in: uniqueMembers }
            }
        })

        if(users.length !== uniqueMembers.length){
            throw new AppError("Not all members exist")
        }

        // Creates the project in the database
        const project = await prisma.project.create({
            data: {
                name, 
                description
            }
        })

        // Adds the members to the database
        for(let member of uniqueMembers){
            await prisma.projectMember.create({
                data: {
                    userId: member,
                    projectId: project.id
                }
            })
        }

        return response.json({ project })
    }

    async index(request: Request, response: Response){
        const projects = await prisma.project.findMany({
            select: {
                name: true,
                description: true,
                updatedAt: true,
                _count: true
            }
        })

        return response.json( projects )
    }

    async show(request: Request, response: Response){
        const project_id = z
        .uuid()
        .parse(request.params.project_id)

        const projectMembers = await prisma.project.findMany({
            where: {
                id: project_id
            },
            select: {
                name: true,
                description: true,
                members: {
                    select: {
                        member: {
                            select: {
                                name: true,
                                email: true
                            }
                        }
                    }
                }
            }
        })

        const cleanProjects = projectMembers.map( project => ({
            ...project,
            members: project.members.map(m => m.member)
        }))

        return response.json( cleanProjects )
    }

    async update(request: Request, response: Response){
        return response.json({ message: "atualizooo" })
    }
}

export { ProjectsController }