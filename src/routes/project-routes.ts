import { Router } from "express";

import { ProjectsController } from "@/controllers/projects-controller";

import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";

const projectRoutes = Router()
const projectsController = new ProjectsController()

projectRoutes.post("/", ensureAuthenticated, projectsController.create)

export { projectRoutes}