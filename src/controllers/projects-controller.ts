import { Request, Response } from "express";

import { z } from "zod"
import { prisma } from "@/database/prisma";

import { AppError } from "@/utils/app-error";
import { UserRole } from "@prisma/client";
import { ProjectRole } from "@prisma/client";

interface AddMembers {
    id: string,
    projectRole: ProjectRole
}

class ProjectsController{
    async create(request: Request, response: Response){
        const bodySchema = z.object({
            name: z.string().min(3).trim(),
            description: z.string().min(20),
            members: z.array(
                z.object({
                    id: z.uuid(),
                    projectRole: z.enum([ProjectRole.Mentor, ProjectRole.Student])
                })
            ).min(1)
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
            if(!uniqueMembers.includes(members[i].id)){
                uniqueMembers.push(members[i].id)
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

        // Checks if there is a Mentor
        const mentors: string[] = []

        members.forEach(member => {
            if(member.projectRole === ProjectRole.Mentor){
                mentors.push(member.id)
            }
        })

        if(!mentors[0]){
            throw new AppError("Project must have a mentor professor")
        }

        users.forEach(user => {
            // Verifies if the professor is selected as Mentor
            if( user.role === UserRole.Professor && !mentors.includes(user.id)){
                throw new AppError("Professors must be mentors")
            }
        })

        // Creates the project in the database
        const project = await prisma.project.create({
            data: {
                name, 
                description
            }
        })

        // Adds the members to the database
        const membersList = members.map(member => ({
            projectRole: member.projectRole,
            userId: member.id,
            projectId: project.id
        }))

        await prisma.projectMember.createMany({
            data: membersList
        })
    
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
            members: z.array(
                z.object({
                    id: z.uuid(),
                    projectRole: z.enum([ProjectRole.Mentor, ProjectRole.Student])
                })
            ).min(1)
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
        const newUsers: string[] = []

        for(let i in newMembers){
            newUsers.push(newMembers[i].id)
        }
        
        const validMembers = await prisma.user.findMany({
            where: {
                id: { in: newUsers }
            },
            select: {
                id: true,
                role: true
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

        // Checks if there is a Mentor
        const mentors: string[] = []

        newMembers.forEach(member => {
            if(member.projectRole === ProjectRole.Mentor){
                mentors.push(member.id)
            }
        })

        if(!mentors[0]){
            throw new AppError("Project must have a mentor professor")
        }

        validMembers.forEach(user => {
            // Verifies if the professor is selected as Mentor
            if( user.role === UserRole.Professor && !mentors.includes(user.id)){
                throw new AppError("Professors must be mentors")
            }
        })

        const oldMembers = currentMembers.map(member => member.userId )

        const membersToRemove: string[] = []
        const membersToAdd: AddMembers[] = []

        // List of registers of members that will be removed
        for(let i in oldMembers){
            // Checks if the old member is in the database and is not in the new list            
            if(!newUsers.includes(oldMembers[i]) && oldMembers[i] !== null){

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

                membersToRemove.push(register.id)
            }
        }

        // List of members that will be added
        for(let i in newMembers){
            if(!oldMembers.includes(newMembers[i].id)){
                membersToAdd.push(newMembers[i])
            }
        }
 
        // Creates register of project members in the database
        if(membersToAdd[0]){
            const data = membersToAdd.map(member => ({
                userId: member.id,
                projectId: project_id,
                projectRole: member.projectRole
            }))

            await prisma.projectMember.createMany({
                data
            })
        }

        // Removes old users registers
        await prisma.projectMember.deleteMany({
            where: {
                id: { in: membersToRemove }
            }
        })

        return response.json()
    }
}

export { ProjectsController }