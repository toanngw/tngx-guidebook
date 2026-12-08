import { PageContainer } from "@/components/handbook/layout";
import { getPreviewData, stopPath } from "@/features/preview/data";
import { NoteEditor } from "@/features/preview/note-editor";

export default async function NewNote({
  params,
  searchParams,
}: PageProps<"/stops/[stopId]/notes/new">) {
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
