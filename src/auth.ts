import NextAuth from "next-auth";
import Auth0 from "next-auth/providers/auth0";
import type { AppRole } from "@/lib/roles";

declare module "next-auth" {
  interface Session {
    idToken?: string;
    user: {
      id?: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role: AppRole;
    };
  }
}

function collectRolesFromObject(obj: Record<string, unknown> | undefined): string[] {
  if (!obj) return [];
  const roles = new Set<string>();

  const candidates = [
    obj.roles,
    obj["https://educlass/roles"],
    (obj.app_metadata as { roles?: unknown } | undefined)?.roles,
  ];

  for (const list of candidates) {
    if (Array.isArray(list)) {
      for (const item of list) {
        if (typeof item === "string") roles.add(item.toLowerCase());
      }
    }
  }

  return Array.from(roles);
}

function extractAuth0Roles(
  idToken?: string,
  profile?: Record<string, unknown>
): string[] {
  const roles = new Set<string>(collectRolesFromObject(profile));

  if (idToken) {
    try {
      const payloadBase64 = idToken.split(".")[1];
      if (payloadBase64) {
        const decoded = JSON.parse(
          Buffer.from(payloadBase64, "base64url").toString("utf8")
        ) as Record<string, unknown>;
        for (const role of collectRolesFromObject(decoded)) {
          roles.add(role);
        }
      }
    } catch {
      // Ignore malformed JWT; fallback to profile claims
    }
  }

  return Array.from(roles);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Auth0({
      clientId: process.env.AUTH_AUTH0_ID,
      clientSecret: process.env.AUTH_AUTH0_SECRET,
      issuer: process.env.AUTH_AUTH0_ISSUER,
    }),
  ],
  session: {
    strategy: "jwt",
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account) {
        const roles = extractAuth0Roles(
          account.id_token,
          profile as Record<string, unknown> | undefined
        );
        token.role = roles.includes("admin") ? "ADMIN" : "VIEWER";
        if (account.id_token) {
          token.idToken = account.id_token;
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role === "ADMIN" ? "ADMIN" : "VIEWER";
      }
      if (typeof token.idToken === "string") {
        session.idToken = token.idToken;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/unauthorized",
  },
});
