import { handbookSession, stopRecord } from "@/features/management/data";
import { isPreviewEnabled } from "@/features/preview/mode";
import { GuideNoteEditor } from "@/features/notes/editor";
import { blankDocument } from "@/features/notes/content";
import { noteTour } from "@/features/notes/data";
import { PageContainer } from "@/components/handbook/layout";
import { getPreviewData, stopPath } from "@/features/preview/data";
import { NoteEditor } from "@/features/preview/note-editor";

export default async function NewNote({
  params,
  searchParams,
}: PageProps<"/stops/[stopId]/notes/new">) {
  if (!isPreviewEnabled()) {
    const session = await handbookSession();
    const stop = await stopRecord(session, (await params).stopId);
    const tour = await noteTour(session, stop.id, (await searchParams).tourId);
    return (
      <PageContainer width="reading" className="pt-5 sm:pt-8">
        <GuideNoteEditor
          stop={stop.id}
          tour={tour?.id}
          stopTitle={stop.title}
          back={stopPath(stop.id, tour)}
          images={{}}
          initial={{ title: "", type: "general", content: blankDocument }}
        />
      </PageContainer>
    );
  }
  const data = await getPreviewData();
  const stop = data.stop((await params).stopId);
  const tour = data.tourContext((await searchParams).tourId, stop.id);

  return (
    <PageContainer width="reading" className="pt-8 sm:pt-12">
      <NoteEditor
        title="Draft note"
        eyebrow={stop.title}
        description="Try writing a sample note. Changes stay on this screen."
        back={stopPath(stop.id, tour)}
        initial={{ title: "", type: "general", body: "" }}
      />
    </PageContainer>
  );
}
