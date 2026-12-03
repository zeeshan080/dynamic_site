
import { neon } from "@neondatabase/serverless";
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/better-auth";

function getDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing");
  }

  return neon(process.env.DATABASE_URL);
}

// GET - Load all notes
export async function GET(req: NextRequest) {
  const session = await auth.api.getSession({
  headers: req.headers,
});

if (!session) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    const sql = getDb();

    const notes = await sql`
      SELECT id, title, content, image_url, created_at
      FROM notes
      ORDER BY created_at DESC, id DESC
    `;

    return NextResponse.json(notes);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to load notes" },
      { status: 500 }
    );
  }
}

// POST - Save a new note
export async function POST(req: NextRequest) {
  const session = await auth.api.getSession({
  headers: req.headers,
});

if (!session) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    const body = await req.json();
    const { title, content, imageUrl } = body;

    if (
      typeof title !== "string" ||
      typeof content !== "string" ||
      !title.trim() ||
      !content.trim()
    ) {
      return NextResponse.json(
        { error: "Title and content are required" },
        { status: 400 }
      );
    }

    const sql = getDb();

    const baseUrl = process.env.R2_PUBLIC_URL?.trim().replace(/\/$/, "");

    if (
      imageUrl != null &&
      (typeof imageUrl !== "string" ||
        !baseUrl ||
        !imageUrl.startsWith(`${baseUrl}/notes/`))
    ) {
      return NextResponse.json(
        { error: "Invalid image URL" },
        { status: 400 }
      );
    }

    const [note] = await sql`
    INSERT INTO notes (title, content, image_url)
    VALUES (
      ${title.trim()},
      ${content.trim()},
      ${imageUrl ?? null}
    )
    RETURNING id, title, content, image_url, created_at
  `;

    return NextResponse.json(note, { status: 201 });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to save note" },
      { status: 500 }
    );
  }
}

// DELETE - Delete a note
export async function DELETE(req: NextRequest) {
  const session = await auth.api.getSession({
  headers: req.headers,
});

if (!session) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    const body = await req.json();
    const id = Number(body.id);

    if (!Number.isSafeInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: "Invalid note ID" },
        { status: 400 }
      );
    }

    const sql = getDb();

    await sql`
      DELETE FROM notes WHERE id = ${id}
    `;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to delete note" },
      { status: 500 }
    );
  }
}


 // PUT - Update an existing note
export async function PUT(req: NextRequest) {
  const session = await auth.api.getSession({
  headers: req.headers,
});

if (!session) {
  return NextResponse.json(
    { error: "Unauthorized" },
    { status: 401 }
  );
}
  try {
    const body = await req.json();
    const { id, title, content, imageUrl } = body;

    const noteId = Number(id);

    if (
      !Number.isSafeInteger(noteId) ||
      noteId <= 0 ||
      typeof title !== "string" ||
      typeof content !== "string" ||
      !title.trim() ||
      !content.trim()
    ) {
      return NextResponse.json(
        { error: "Invalid note data" },
        { status: 400 }
      );
    }

    const sql = getDb();

   const [updatedNote] = await sql`
        UPDATE notes
        SET
          title = ${title.trim()},
          content = ${content.trim()},
          image_url = ${imageUrl ?? null}
        WHERE id = ${noteId}
        RETURNING id, title, content, image_url, created_at
      `;
    if (!updatedNote) {
      return NextResponse.json(
        { error: "Note not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedNote);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to update note" },
      { status: 500 }
    );
  }
}
