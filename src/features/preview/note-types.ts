export const noteTypes = {
  general: "General",
  guide_script: "Guide Script",
  cultural_knowledge: "Cultural Knowledge",
  vocabulary: "Vocabulary",
  guest_qa: "Guest Q&A",
  operation: "Operation",
} as const;

export type NoteType = keyof typeof noteTypes;

export function isNoteType(value: unknown): value is NoteType {
  return typeof value === "string" && Object.hasOwn(noteTypes, value);
}
