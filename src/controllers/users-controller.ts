import { Request, Response } from "express";

class UsersController{
    create(request: Request, response: Response){
        return response.json({ message: process.env.DATABASE_URL })
    }
}

export { UsersController }