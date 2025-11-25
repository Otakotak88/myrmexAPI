import { Request, Response, NextFunction } from "express";

import { prisma } from "@/database/prisma";
import { z } from "zod"
import { AppError } from "@/utils/app-error";
import { UserRole } from "@prisma/client";

async function checkProjectMembers(request: Request, response: Response, next: NextFunction){
    const project_id = z
    .uuid()
    .parse(request.params.project_id)

    const project = await prisma.project.findUnique({
        where: {
            id: project_id
        },
        select: {
            members: {
                select: {
                    userId: true
                }
            }
        }
    })
    
    if(!project){
        throw new AppError("Project not found", 404)
    }

    let userInProject: boolean = false

    project.members.forEach(member => member.userId === request.user?.id ? userInProject = true : userInProject )

    if(request.user?.role !== UserRole.Admin && !userInProject ){
        throw new AppError("Unauthorized", 401)
    }

    next()
}

export { checkProjectMembers }