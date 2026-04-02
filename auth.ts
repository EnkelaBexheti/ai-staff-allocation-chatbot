import type { NextAuthOptions } from "next-auth";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { query } from "@/lib/db";
import bcrypt from "bcryptjs";

export const authOptions: NextAuthOptions = {
    session: {
        strategy: "jwt",
    },
    providers: [
        Credentials({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                console.log("CREDENTIALS:", credentials);

                if (!credentials?.email || !credentials.password) {
                    console.log("NO CREDENTIALS");
                    return null;
                }

                const result = await query(
                    `SELECT id, name, email, password_hash, role FROM users WHERE email = $1`,
                    [credentials.email]
                );

                const user = result.rows[0];
                console.log("USER ROW:", user);

                if (!user) {
                    console.log("NO USER FOR EMAIL");
                    return null;
                }

                // TEMPORARY: ignore password check, always log in this user
                // just to verify everything else works
                return {
                    id: String(user.id),
                    name: user.name,
                    email: user.email,
                    role: user.role,
                };
            }

        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                (token as any).role = (user as any).role;
            }
            return token;
        },
        async session({ session, token }) {
            if (session.user) {
                (session.user as any).role = (token as any).role;
            }
            return session;
        },
    },
    pages: {
        signIn: "/login",
    },
    secret: process.env.NEXTAUTH_SECRET,
};

// API route uses this:
const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };
