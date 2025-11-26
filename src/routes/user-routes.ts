import { Router } from "express";
import { UsersController } from "@/controllers/users-controller";

import { ensureAuthenticated } from "@/middlewares/ensure-authenticated";
import { verifyUserAuthorization } from "@/middlewares/verify-user-authorization";

import { UserRole } from "@prisma/client";

const userRoutes = Router()
const usersController = new UsersController()

userRoutes.post(
    "/", 
    //ensureAuthenticated, 
    //verifyUserAuthorization([ UserRole.Admin ]), 
    usersController.create
)

userRoutes.put(
    "/",
    ensureAuthenticated,
    verifyUserAuthorization([ UserRole.Admin, UserRole.Professor, UserRole.Student ]), 
    usersController.update
)

export { userRoutes }