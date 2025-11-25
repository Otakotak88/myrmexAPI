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
        
        // Checks if there are any duplicate member
        const uniqueMembers: string[] = []

        for(let i in members){
            if(!uniqueMembers.includes(members[i])){
                uniqueMembers.push(members[i])
            }
        }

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

        const project = await prisma.project.findUnique({
            where: {
                id: project_id
            },
            include: {
                members: {
                    select: {
                        member: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                role: true,
                                createdAt: true,
                                updatedAt: true,
                                _count: true
                            }
                        }
                    }
                }
            }
        })

        if(!project){
            throw new AppError("Project not found", 404)
        }

        const cleanProject = {
            ...project,
            members: project?.members.map(member => [
                member.member
            ])
        }

        return response.json( cleanProject )
    }

    async update(request: Request, response: Response){
        const project_id = z
        .uuid()
        .parse(request.params.project_id)

        const bodySchema = z.object({
            name: z.string().min(3),
            description: z.string().min(20),
            members: z.array(z.uuid()).min(1, { message: "Project must have 1 or more members" })
        })

        const { name, description, members: newMembers } = bodySchema.parse(request.body)

        // Updates the project on the "projects" table
        const project = await prisma.project.update({
            where: {
                id: project_id
            },
            data: {
                name,
                description
            }
        })

        // Verifies if all new members exist
        const validMembers = await prisma.user.findMany({
            where: {
                id: {in: newMembers}
            }
        })

        if(validMembers.length !== newMembers.length){
            throw new AppError("Not all members exists")
        }

        // Gets all the current members of the project
        const currentMembers = await prisma.projectMember.findMany({
            where: {
                projectId: project_id
            },
            select: {
                userId: true
            }
        })

        const oldMembers = currentMembers.map(member => member.userId )

        const removeMembers: string[] = []
        const addMembers: string[] = []

        // List of registers of members that will be removed
        for(let i in oldMembers){
            if(!newMembers.includes(oldMembers[i]) && oldMembers[i] !== null){

                const register = await prisma.projectMember.findFirst({
                    where: {
                        projectId: project_id,
                        userId: oldMembers[i]
                    },
                    select: {
                        id: true
                    }
                })

                if(!register){
                    throw new AppError("Register not found", 404)
                }

                removeMembers.push(register.id)
            }
        }

        // List of members that will be added
        for(let i in newMembers){
            if(!oldMembers.includes(newMembers[i]) && newMembers[i] !== null){
                addMembers.push(newMembers[i])
            }
        }

        // Creates register of project members in the database
        if(addMembers[0]){
            const data = addMembers.map(userId => ({
                userId,
                projectId: project_id
            }))

            await prisma.projectMember.createMany({
                data
            })
        }

        // Removes old users registers
        await prisma.projectMember.deleteMany({
            where: {
                id: { in: removeMembers }
            }
        })

        return response.json({ addMembers, removeMembers })
    }
}

export { ProjectsController }