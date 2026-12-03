
"use client";

import { useEffect, useState } from "react";

type Note = {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
};

export default function PublicNotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [failedImages, setFailedImages] = useState<number[]>([]);

  useEffect(() => {
    async function loadNotes() {
      try {
        const res = await fetch("/api/public-notes");

        if (!res.ok) {
          throw new Error("Failed to load notes");
        }

        const data: Note[] = await res.json();
        setNotes(data);
      } catch {
        setError("Unable to load notes.");
      } finally {
        setLoading(false);
      }
    }

    loadNotes();
  }, []);

  // Search notes by title or description
  const filteredNotes = notes.filter((note) =>
    `${note.title} ${note.content}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-gray-50 text-gray-900">
      {/* HEADER */}
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold">
              Daily Notes
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Explore my shared notes
            </p>
          </div>

          <a
            href="/login"
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium hover:bg-gray-100"
          >
            Admin Login
          </a>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <div className="mx-auto max-w-5xl px-6 py-10">
        <div className="mb-8">
          <h2 className="mb-2 text-3xl font-bold">
            My Notes Collection
          </h2>

          <p className="text-gray-600">
            Browse notes, ideas, and learning resources.
          </p>
        </div>

        {/* SEARCH */}
        <div className="mb-8">
          <input
            type="search"
            placeholder="Search notes by title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:border-blue-500"
          />
        </div>

        {/* LOADING */}
        {loading && (
          <div className="rounded-xl bg-white p-10 text-center text-gray-500">
            Loading notes...
          </div>
        )}

        {/* ERROR */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-600">
            {error}
          </div>
        )}

        {/* NOTES LIST */}
        {!loading && !error && (
          <>
            <div className="mb-5 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                {filteredNotes.length} notes found
              </p>
            </div>

            {filteredNotes.length === 0 ? (
              <div className="rounded-xl bg-white p-10 text-center shadow-sm">
                <p className="text-gray-500">
                  No notes found.
                </p>
              </div>
            ) : (
              <div className="grid items-start gap-6 md:grid-cols-2">
                {filteredNotes.map((note) => (
                  <article
                    key={note.id}
                    className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                  >
                    {/* NOTE IMAGE */}
                    {note.image_url && (
                      <div className="bg-gray-100">
                        {failedImages.includes(note.id) ? (
                          <div className="flex h-40 items-center justify-center text-sm text-gray-500">
                            Image unavailable
                          </div>
                        ) : (
                          <img
                            src={note.image_url}
                            alt={note.title}
                            loading="lazy"
                            onError={() => {
                              setFailedImages((prev) =>
                                prev.includes(note.id)
                                  ? prev
                                  : [...prev, note.id]
                              );
                            }}
                            className="max-h-80 w-full object-contain"
                          />
                        )}
                      </div>
                    )}

                    {/* NOTE DETAILS */}
                    <div className="p-6">
                      <p className="mb-3 text-sm text-gray-500">
                        {new Date(
                          note.created_at
                        ).toLocaleDateString()}
                      </p>

                      <h3 className="mb-3 text-xl font-semibold">
                        {note.title}
                      </h3>

                      <p className="whitespace-pre-wrap break-words text-gray-600">
                        {note.content}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* FOOTER */}
      <footer className="mt-12 border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-500">
        Daily Notes — Public Reading Page
      </footer>
    </main>
  );
}
