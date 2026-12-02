import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import z from "zod"
import { db } from "../database/client.ts"
import { classes, classSchedule } from "../database/schema.ts"
import { checkRequestJWT } from "../routes/hooks/check-request-jwt.ts"
import { getAuthenticatedUserFromRequest } from "../utils/get-authenticated-user-from-request.ts"

const costSchema = z.union([
    z.number().positive(),
    z.string().regex(/^\d+(\.\d{1,2})?$/, "Informe um valor válido")
])

export const createClassRouter: FastifyPluginAsyncZod = async (server) => {
    server.post("/classes", {
        preHandler: [checkRequestJWT],
        schema: {
            tags: ["Classes"],
            summary: "Create class",
            security: [{ cookieAuth: [] }, { bearerAuth: [] }],
            body: z.object({
                subject: z.string().min(1, "A matéria é obrigatória"),
                cost: costSchema,
                schedule: z.array(z.object({
                    weekDay: z.number().int().min(0).max(6),
                    from: z.number().int().min(0),
                    to: z.number().int().min(0)
                })).optional().default([])
            }),
            response: {
                201: z.object({ classId: z.uuid() })
            }
        }
    }, async (request, reply) => {
        const user = getAuthenticatedUserFromRequest(request)
        const { subject, cost, schedule } = request.body

        const classId = await db.transaction(async (transaction) => {
            const [createdClass] = await transaction
                .insert(classes)
                .values({
                    subject,
                    cost: String(cost),
                    userId: user.sub
                })
                .returning({ id: classes.id })

            if (schedule.length > 0) {
                await transaction.insert(classSchedule).values(
                    schedule.map((item) => ({
                        ...item,
                        classId: createdClass.id
                    }))
                )
            }

            return createdClass.id
        })

        return reply.status(201).send({ classId })
    })
}
