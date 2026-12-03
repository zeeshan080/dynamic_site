
import { NextRequest, NextResponse } from "next/server";
import { createSession } from "../../../lib/auth";

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  if (username !== process.env.USERNAME  || 
    password !== process.env.PASSWORD) {
    return NextResponse.json(
      { error: "Invalid username or password" },
      { status: 401 }
    );
  }

  const response = NextResponse.json({ success: true });

  response.cookies.set("notes_session", createSession(), {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
