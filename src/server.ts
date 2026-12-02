import fastifyCookie from "@fastify/cookie"
import cors from "@fastify/cors"
import scalarAPIReference from "@scalar/fastify-api-reference"
import fastifySwagger from "@fastify/swagger"
import fastify from "fastify"
import {
    jsonSchemaTransform,
    serializerCompiler,
    type ZodTypeProvider,
    validatorCompiler
} from "fastify-type-provider-zod"
import { createClassRouter } from "./routers/create-classes.ts"
import { createSessionRouter } from "./routers/create-session.ts"
import { createUserRouter } from "./routers/create-users.ts"
import { env } from "./utils/env.ts"

const server = fastify({
    logger: {
        transport: {
            target: "pino-pretty",
            options: {
                translateTime: "HH:MM:ss Z",
                ignore: "pid, hostname"
            }
        }
    }
}).withTypeProvider<ZodTypeProvider>()

server.register(fastifySwagger, {
    openapi: {
        info: {
            title: "Proffy API",
            version: "1.0.0"
        },
        components: {
            securitySchemes: {
                cookieAuth: {
                    type: "apiKey",
                    in: "cookie",
                    name: "token"
                },
                bearerAuth: {
                    type: "apiKey",
                    in: "header",
                    name: "Authorization"
                }
            }
        }
    },
    transform: jsonSchemaTransform
})

server.register(cors, {
    origin: "*",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Platform"],
    credentials: true
})

server.register(fastifyCookie, {
    secret: env.COOKIE_SECRET
})

server.register(scalarAPIReference, {
    routePrefix: "/docs"
})

server.setValidatorCompiler(validatorCompiler)
server.setSerializerCompiler(serializerCompiler)

server.get("/", async (_request, reply) => {
    return reply.redirect("/docs")
})

server.register(createUserRouter)
server.register(createSessionRouter)
server.register(createClassRouter)

server.listen({ port: 3333 }).then(() => {
    console.log("HTTP server is running")
})
