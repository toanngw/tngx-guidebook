import { handbookSession, stopRecord } from "@/features/management/data";
import { isPreviewEnabled } from "@/features/preview/mode";
import { isNoteType } from "@/features/preview/note-types";
import { GuideNoteEditor } from "@/features/notes/editor";
import { noteHref, noteTour, readNote } from "@/features/notes/data";
import { noteImagePaths } from "@/features/notes/content";
import { signedNoteImages } from "@/features/notes/media";
import { parseNote } from "@/features/notes/validation";
import { Breadcrumb, PageHeader } from "@/components/handbook/page";
import { PageContainer } from "@/components/handbook/layout";
import { getPreviewData, notePath, noteText } from "@/features/preview/data";
import { NoteEditor } from "@/features/preview/note-editor";

export default async function EditNote({
  params,
  searchParams,
}: PageProps<"/notes/[noteId]/edit">) {
  if (!isPreviewEnabled()) {
    const session = await handbookSession();
    const note = await readNote(session, (await params).noteId);
    const [stop, tour] = await Promise.all([
      stopRecord(session, note.stop_id),
      noteTour(session, note.stop_id, (await searchParams).tourId),
    ]);
    const parsed = parseNote(note.content);
    const back = noteHref(note.id, tour);
    return (
      <PageContainer width="reading" className="pt-5 sm:pt-8">
        {parsed ? (
          <GuideNoteEditor
            key={note.id}
            stop={stop.id}
            stopTitle={stop.title}
            tour={tour?.id}
            back={back}
            existing={{ id: note.id, revision: note.updated_at }}
            images={await signedNoteImages(session, noteImagePaths(parsed.doc))}
            initial={{
              title: note.title,
              type: isNoteType(note.type) ? note.type : "general",
              content: parsed.doc,
            }}
          />
        ) : (
          <>
            <Breadcrumb href={back} label="Back to note" />
            <PageHeader title="Edit note" />
            <p role="alert" className="mt-4 text-sm text-destructive">
              This note contains unsupported content. Opening it in the editor
              could lose existing data.
            </p>
          </>
        )}
      </PageContainer>
    );
  }
  const data = await getPreviewData();
  const note = data.note((await params).noteId);
  const tour = data.tourContext((await searchParams).tourId, note.stopId);

  return (
    <PageContainer width="reading" className="pt-8 sm:pt-12">
      <NoteEditor
        title="Edit note"
        description="Try editing this sample note. Changes stay on this screen."
        back={notePath(note.id, tour)}
        initial={{ title: note.title, type: note.type, body: noteText(note) }}
      />
    </PageContainer>
  );
}
