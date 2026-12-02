import { verify } from "argon2"
import { eq } from "drizzle-orm"
import jwt from "jsonwebtoken"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import z from "zod"
import { db } from "../database/client.ts"
import { users } from "../database/schema.ts"
import { env } from "../utils/env.ts"

export const createSessionRouter: FastifyPluginAsyncZod = async (server) => {
    server.post("/sessions", {
        schema: {
            tags: ["Auth"],
            summary: "Create session",
            headers: z.object({
                "x-platform": z.enum(["web", "mobile"]).default("mobile")
            }),
            body: z.object({
                email: z.email("Informe um e-mail válido"),
                password: z.string().min(1, "A senha é obrigatória")
            })
        }
    }, async (request, reply) => {
        const { email, password } = request.body
        const [user] = await db
            .select()
            .from(users)
            .where(eq(users.email, email))
            .limit(1)

        if (!user || !(await verify(user.password, password))) {
            return reply.status(401).send()
        }

        const token = jwt.sign({
            sub: user.id,
            role: user.role ?? "student"
        }, env.JWT_TOKEN)

        if (request.headers["x-platform"] === "web") {
            return reply
                .setCookie("token", token, {
                    httpOnly: true,
                    sameSite: "lax",
                    secure: env.NODE_ENV === "production",
                    path: "/"
                })
                .status(200)
                .send()
        }

        return reply.status(200).send({ token })
    })
}
