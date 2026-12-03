
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { connection } from "next/server";
import { auth } from "@/lib/better-auth";
import NotesClient from "./NotesClient";

export const instant = false;

export default async function Home() {
  await connection();

  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return <NotesClient />;
}
