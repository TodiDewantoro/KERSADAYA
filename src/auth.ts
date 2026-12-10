import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";

// Demo login for local work without Google keys. Never on in production.
export const DEV_LOGIN = process.env.KERSADAYA_DEV_LOGIN === "1" && process.env.NODE_ENV !== "production";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google,
    ...(DEV_LOGIN
      ? [Credentials({ id: "demo", name: "Demo", credentials: {}, authorize: () => ({ id: "demo", name: "Pengguna demo" }) })]
      : []),
  ],
  pages: { signIn: "/gabungkan" },
});
