"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@/auth";

export async function signInWithSSO(redirectTo = "/admin") {
  await signIn("auth0", { redirectTo }, { prompt: "login" });
}

export async function signOutUser() {
  await signOut({ redirect: false });

  const issuer = process.env.AUTH_AUTH0_ISSUER?.replace(/\/+$/, "");
  const clientId = process.env.AUTH_AUTH0_ID;
  const baseUrl =
    process.env.AUTH_URL ??
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

  if (issuer && clientId) {
    const logoutUrl = new URL(`${issuer}/v2/logout`);
    logoutUrl.searchParams.set("client_id", clientId);
    logoutUrl.searchParams.set("returnTo", baseUrl);
    redirect(logoutUrl.toString());
  }

  redirect("/");
}
