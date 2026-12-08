import { PageContainer } from "@/components/handbook/layout";
import { getPreviewData, notePath, noteText } from "@/features/preview/data";
import { NoteEditor } from "@/features/preview/note-editor";

export default async function EditNote({
  params,
  searchParams,
}: PageProps<"/notes/[noteId]/edit">) {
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
