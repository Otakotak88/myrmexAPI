class AppError{
    message: string
    statusCode: number
    constructor(message: string, status: number = 400){
        this.message = message
        this.statusCode = status
    }
}

export { AppError }