import { Request, Response } from "express";

class ProjectsController{
    async create(request: Request, response: Response){
        return response.json({ message: "teste ok" })
    }
}

export { ProjectsController }