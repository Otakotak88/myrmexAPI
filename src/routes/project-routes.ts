import { Router } from "express";

import { ProjectsController } from "@/controllers/projects-controller";

import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verify-user-authorization";
import { checkProjectMembers } from "@/middlewares/check-project-members";

import { UserRole } from "@prisma/client";

const projectRoutes = Router()
const projectsController = new ProjectsController()

projectRoutes.post(
    "/", 
    ensureAuthenticated, 
    verifyUserAuthorization([ UserRole.Admin, UserRole.Professor, UserRole.Student ]), 
    projectsController.create
)

projectRoutes.get(
    "/:project_id", 
    ensureAuthenticated, 
    verifyUserAuthorization([ UserRole.Admin, UserRole.Professor, UserRole.Student ]), 
    projectsController.index
)

projectRoutes.get(
    "/:project_id/details", 
    ensureAuthenticated, 
    verifyUserAuthorization([ UserRole.Admin, UserRole.Professor, UserRole.Student ]), 
    projectsController.show
)

projectRoutes.put(
    "/:project_id",
    ensureAuthenticated,
    verifyUserAuthorization([ UserRole.Admin, UserRole.Professor, UserRole.Student ]),
    checkProjectMembers,
    projectsController.update
)


export { projectRoutes }