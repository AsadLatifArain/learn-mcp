// Shared schemas for the notes example. Keeping them in one module means the
// tool inputs, the stored record, and the tests all agree on the same shape.

import { z } from "zod";

export const NOTE_PREFIX = "note:";
export const MAX_TITLE_LENGTH = 120;
export const MAX_BODY_LENGTH = 5_000;
export const MAX_TAGS = 10;
export const MAX_TAG_LENGTH = 24;

// The exact shape written to Workers KV. Read paths validate against it, so a
// corrupted record is reported instead of being treated as a valid note.
export const storedNoteSchema = z.object({
  id: z.uuid(),
  title: z.string().min(1).max(MAX_TITLE_LENGTH),
  body: z.string().min(1).max(MAX_BODY_LENGTH),
  tags: z.array(z.string().min(1).max(MAX_TAG_LENGTH)).max(MAX_TAGS),
  createdAt: z.iso.datetime(),
});

export type StoredNote = z.infer<typeof storedNoteSchema>;

// list_notes returns summaries (no body) so a page stays small.
export const noteSummarySchema = storedNoteSchema.pick({
  id: true,
  title: true,
  tags: true,
  createdAt: true,
});

export type NoteSummary = z.infer<typeof noteSummarySchema>;

export const listNotesOutputSchema = z.object({
  notes: z.array(noteSummarySchema),
  nextCursor: z.string().nullable(),
  // Records that exist but could not be read as valid notes. Reported, never
  // returned as if they were valid.
  unreadableCount: z.number().int().nonnegative(),
});

export const deleteNoteOutputSchema = z.object({
  id: z.uuid(),
  title: z.string(),
});
