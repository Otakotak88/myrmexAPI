export const authConfig: AuthConfig = {
    jwt: {
        expiresIn: process.env.EXPIRES_IN,
        secret: process.env.JWT_SECRET
    }
}