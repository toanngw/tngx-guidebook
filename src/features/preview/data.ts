import { requireUser } from "@/features/auth/session";
import { isPreviewEnabled } from "./mode";
import { notFound } from "next/navigation";
import type { PreviewNote, PreviewTour } from "./fixtures";

const loadFixtures =
  process.env.NODE_ENV === "development"
    ? () => import("./fixtures")
    : undefined;

export async function getPreviewData() {
  if (!loadFixtures || !isPreviewEnabled()) {
    await requireUser();
    notFound();
  }
  const { tours, stops, notes } = await loadFixtures();
  const notesFor = (stopId: string) =>
    notes
      .filter((note) => note.stopId === stopId)
      .sort(
        (a, b) =>
          b.updated.localeCompare(a.updated) || a.id.localeCompare(b.id),
      );

  return {
    tours,
    tour(id: string) {
      return tours.find((tour) => tour.id === id) ?? notFound();
    },
    stop(id: string) {
      return stops.find((stop) => stop.id === id) ?? notFound();
    },
    note(id: string) {
      return notes.find((note) => note.id === id) ?? notFound();
    },
    notesFor,
    itinerary(tour: PreviewTour) {
      return tour.stopIds.map((id) => ({
        stop: stops.find((stop) => stop.id === id) ?? notFound(),
        count: notesFor(id).length,
      }));
    },
    linkedTours(stopId: string) {
      return tours.filter((tour) => tour.stopIds.includes(stopId));
    },
    tourContext(value: string | string[] | undefined, stopId: string) {
      return tours.find(
        (tour) => tour.id === value && tour.stopIds.includes(stopId),
      );
    },
  };
}

export function stopPath(id: string, tour?: Pick<PreviewTour, "id">) {
  return withTour(`/stops/${id}`, tour);
}

export function notePath(
  id: string,
  tour?: Pick<PreviewTour, "id">,
  edit = false,
) {
  return withTour(`/notes/${id}${edit ? "/edit" : ""}`, tour);
}

export function withTour(path: string, tour?: Pick<PreviewTour, "id">) {
  return tour ? `${path}?tourId=${encodeURIComponent(tour.id)}` : path;
}

export function noteText(note: PreviewNote) {
  return note.body
    .map((block) =>
      block.kind === "list"
        ? block.items.map((item) => `• ${item}`).join("\n")
        : block.text,
    )
    .join("\n\n");
}

export function updatedLabel(date: string) {
  return new Intl.DateTimeFormat("en", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(date));
}

export function countLabel(count: number, singular: string) {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}
