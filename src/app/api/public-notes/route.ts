
import { neon } from "@neondatabase/serverless";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error("DATABASE_URL is missing");
    }

    const sql = neon(databaseUrl);

    const notes = await sql`
      SELECT id, title, content,image_url, created_at
      FROM notes
      ORDER BY created_at DESC, id DESC
    `;

    return NextResponse.json(notes);
  } catch (error) {
    console.error("Public notes error:", error);

    return NextResponse.json(
      { error: "Failed to load notes" },
      { status: 500 }
    );
  }
}
