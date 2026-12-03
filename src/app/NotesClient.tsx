
"use client";

import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";

type Note = {
  id: number;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
};

export default function NotesClient() {
  // Notes
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Form
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  // Image
  const [image, setImage] = useState<File | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageInputKey, setImageInputKey] = useState(0);

  // Load notes from NeonDB
  async function loadNotes() {
    try {
      const res = await fetch("/api/notes");

      if (!res.ok) {
        throw new Error("Failed to load notes");
      }

      const data: Note[] = await res.json();
      setNotes(data);
      setError("");
    } catch {
      setError("Failed to load notes from database.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotes();
  }, []);

  // Reset form
  function resetForm() {
    setTitle("");
    setContent("");
    setEditingId(null);
    setImage(null);
    setImageUrl(null);
    setImageInputKey((key) => key + 1);
  }

  // Add / Update note
  async function saveNote() {
    if (!title.trim() || !content.trim() || saving) return;

    setSaving(true);
    setError("");

    try {
      let finalImageUrl = imageUrl;

      // Step 1: Upload image to Cloudflare R2
      if (image) {
        const formData = new FormData();
        formData.append("file", image);

        const uploadRes = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        if (!uploadRes.ok) {
          const result = await uploadRes.json().catch(() => ({}));

          throw new Error(
            result.error || "Failed to upload image"
          );
        }

        const uploaded = await uploadRes.json();
        finalImageUrl = uploaded.imageUrl;

        // Keep URL available if database save fails
        setImageUrl(finalImageUrl);
        setImage(null);
        setImageInputKey((key) => key + 1);
      }

      // Step 2: Save note in NeonDB
      const isEditing = editingId !== null;

      const res = await fetch("/api/notes", {
        method: isEditing ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: editingId,
          title: title.trim(),
          content: content.trim(),
          imageUrl: finalImageUrl,
        }),
      });

      if (!res.ok) {
        const result = await res.json().catch(() => ({}));

        throw new Error(
          result.error || "Failed to save note"
        );
      }

      const savedNote: Note = await res.json();

      // Step 3: Update notes list
      if (isEditing) {
        setNotes((prev) =>
          prev.map((note) =>
            note.id === editingId ? savedNote : note
          )
        );
      } else {
        setNotes((prev) => [savedNote, ...prev]);
      }

      resetForm();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  // Edit existing note
  function editNote(note: Note) {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setImageUrl(note.image_url);
    setImage(null);
    setImageInputKey((key) => key + 1);
    setError("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Cancel editing
  function cancelEdit() {
    resetForm();
    setError("");
  }

  // Delete note
  async function deleteNote(id: number) {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    setDeletingId(id);
    setError("");

    try {
      const res = await fetch("/api/notes", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });

      if (!res.ok) {
        throw new Error("Failed to delete note");
      }

      setNotes((prev) =>
        prev.filter((note) => note.id !== id)
      );

      if (editingId === id) {
        resetForm();
      }
    } catch {
      setError("Failed to delete note.");
    } finally {
      setDeletingId(null);
    }
  }

  // Better Auth logout
  async function logout() {
    try {
      const { error } = await authClient.signOut();

      if (error) {
        throw new Error(error.message || "Logout failed");
      }

      window.location.href = "/login";
    } catch {
      setError("Failed to log out.");
    }
  }

  return (
    <main className="min-h-screen bg-gray-100 p-4 text-gray-900 md:p-8">
      <div className="mx-auto max-w-3xl">

        {/* HEADER */}
        <div className="mb-8 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">
              My Daily Notes
            </h1>

            <p className="mt-2 text-gray-600">
              Notes saved in NeonDB, images in Cloudflare R2.
            </p>
          </div>

          <button
            type="button"
            onClick={logout}
            className="rounded-lg bg-red-500 px-4 py-2 text-white hover:bg-red-600"
          >
            Logout
          </button>
        </div>

        {/* ADD / EDIT NOTE FORM */}
        <div className="mb-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold">
            {editingId !== null
              ? "Edit Note"
              : "Create New Note"}
          </h2>

          {/* Title */}
          <label className="mb-2 block text-sm font-medium">
            Note Title
          </label>

          <input
            type="text"
            placeholder="Enter note title..."
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mb-5 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
          />

          {/* Description */}
          <label className="mb-2 block text-sm font-medium">
            Note Description
          </label>

          <textarea
            placeholder="Write your note here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            className="mb-5 w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-blue-500"
          />

          {/* IMAGE UPLOAD AREA */}
          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium">
              Note Image (Optional)
            </label>

            <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-5">
              <input
                key={imageInputKey}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={saving}
                onChange={(e) => {
                  const selectedFile = e.target.files?.[0] ?? null;

                  if (!selectedFile) return;

                  if (selectedFile.size > 5 * 1024 * 1024) {
                    setError("Maximum image size is 5 MB.");
                    e.target.value = "";
                    return;
                  }

                  if (
                    ![
                      "image/jpeg",
                      "image/png",
                      "image/webp",
                    ].includes(selectedFile.type)
                  ) {
                    setError("Only JPG, PNG and WebP are allowed.");
                    e.target.value = "";
                    return;
                  }

                  setImage(selectedFile);
                  setError("");
                }}
                className="w-full text-sm text-gray-600"
              />

              <p className="mt-3 text-xs text-gray-500">
                Supported: JPG, PNG, WebP. Maximum size: 5 MB.
              </p>

              {/* Selected image information */}
              {image && (
                <div className="mt-4 rounded-lg bg-blue-50 p-3">
                  <p className="text-sm font-medium text-blue-700">
                    Selected: {image.name}
                  </p>
                  <p className="text-xs text-blue-600">
                    The image will upload when you save.
                  </p>
                </div>
              )}

              {/* Existing image preview */}
              {imageUrl && !image && (
                <div className="mt-4">
                  <p className="mb-2 text-sm text-gray-600">
                    Current image:
                  </p>

                  <img
                    src={imageUrl}
                    alt="Note preview"
                    className="max-h-60 w-full rounded-lg border object-contain"
                  />
                </div>
              )}

              {/* Remove image */}
              {(image || imageUrl) && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    setImage(null);
                    setImageUrl(null);
                    setImageInputKey((key) => key + 1);
                  }}
                  className="mt-3 text-sm font-medium text-red-600 hover:text-red-700"
                >
                  Remove Image
                </button>
              )}
            </div>
          </div>

          {/* FORM BUTTONS */}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={saveNote}
              disabled={saving || !title.trim() || !content.trim()}
              className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId !== null
                ? "Update Note"
                : "Save Note"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="rounded-lg bg-gray-200 px-6 py-3 font-medium hover:bg-gray-300 disabled:opacity-50"
              >
                Cancel Edit
              </button>
            )}
          </div>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700"
          >
            {error}
          </div>
        )}

        {/* NOTES LIST */}
        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-semibold">
              Your Notes
            </h2>

            <span className="rounded-full bg-white px-3 py-1 text-sm text-gray-600">
              {notes.length} Notes
            </span>
          </div>

          {loading ? (
            <div className="rounded-xl bg-white p-8 text-center text-gray-500">
              Loading notes...
            </div>
          ) : notes.length === 0 ? (
            <div className="rounded-xl bg-white p-8 text-center text-gray-500">
              No notes yet. Create your first note!
            </div>
          ) : (
            <div className="space-y-4">
              {notes.map((note) => (
                <article
                  key={note.id}
                  className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                  {/* Note Header */}
                  <div className="mb-3 flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold">
                        {note.title}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        {new Date(note.created_at).toLocaleString()}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => editNote(note)}
                        disabled={saving}
                        className="text-sm font-medium text-blue-600 hover:text-blue-800 disabled:opacity-50"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteNote(note.id)}
                        disabled={deletingId === note.id || saving}
                        className="text-sm font-medium text-red-500 hover:text-red-700 disabled:opacity-50"
                      >
                        {deletingId === note.id
                          ? "Deleting..."
                          : "Delete"}
                      </button>
                    </div>
                  </div>

                  {/* Note Content */}
                  <p className="whitespace-pre-wrap break-words text-gray-700">
                    {note.content}
                  </p>

                  {/* Note Image */}
                  {note.image_url && (
                    <div className="mt-4">
                      <img
                        src={note.image_url}
                        alt={note.title}
                        loading="lazy"
                        className="max-h-96 w-full rounded-lg border border-gray-200 object-contain"
                      />
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
