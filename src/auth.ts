import { betterAuth } from "better-auth";
import { pool } from "./config/db.js";
import { createAuthMiddleware, APIError } from "better-auth/api";

const betterAuthSecret = process.env.BETTER_AUTH_SECRET;
const frontendOrigin = new URL(process.env.FRONTEND_URL || "http://localhost:3000").origin;

if (process.env.NODE_ENV === "production" && !betterAuthSecret) {
    throw new Error("BETTER_AUTH_SECRET must be set in production.");
}

export const auth = betterAuth({
    database:pool,
    emailAndPassword: {
        enabled: true,
        minPasswordLength: 8,
        maxPasswordLength: 128,
    },

    hooks: {
    before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-up/email") return;

        const password = ctx.body?.password;

        const strongPassword =
            typeof password === "string" &&
            /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!*?&])[A-Za-z\d@$!*?&]{8,}$/.test(password);

        if (!strongPassword) {
            throw new APIError("BAD_REQUEST", {
                message: "Password must contain uppercase, lowercase, number, and special character.",
            });
        }
    }),
    },

    baseURL: process.env.BACKEND_URL || "http://localhost:5000",
    secret: betterAuthSecret || "local-development-only-secret-change-before-deploy",
    trustedOrigins: [frontendOrigin],


    user: {
        modelName: "USER",
        
        additionalFields: {
            role: {
                type: "string",
                required: false,
                input: false,
                defaultValue: "USER",
            },
            accountStatus: {
                type: "string",
                required: false,
                input: false,
                defaultValue: "ACTIVE",
            },
        },
    },

    session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 din (second e)
    updateAge: 60 * 60 * 24,     // 1 din por por session refresh hobe
  },
})
