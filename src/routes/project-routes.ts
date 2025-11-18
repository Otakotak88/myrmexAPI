import { Router } from "express";

import { ProjectsController } from "@/controllers/projects-controller";

import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verify-user-authorization";

import { UserRole } from "@prisma/client";

const projectRoutes = Router()
const projectsController = new ProjectsController()

projectRoutes.post("/", ensureAuthenticated, verifyUserAuthorization([ UserRole.Admin, UserRole.Professor, UserRole.Student ]), projectsController.create)

export { projectRoutes }