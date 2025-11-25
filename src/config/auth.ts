import { env } from "@/env"

const authConfig: AuthConfig = {
    jwt: {
        expiresIn: env.EXPIRES_IN,
        secret: env.JWT_SECRET
    }
}

export { authConfig }