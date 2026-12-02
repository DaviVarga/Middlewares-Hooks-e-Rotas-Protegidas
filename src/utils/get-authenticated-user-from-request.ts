import type { FastifyRequest } from "fastify"

type AuthenticatedUser = {
    sub: string
    role: "student" | "teacher"
}

export function getAuthenticatedUserFromRequest(
    request: FastifyRequest
): AuthenticatedUser {
    if (!request.user) {
        throw new Error("Authenticated user was not found in the request")
    }

    return request.user
}
