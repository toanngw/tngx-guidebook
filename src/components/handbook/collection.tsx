import {
  ArrowUpRight,
  ChevronRight,
  Clock3,
  MapPin,
  NotebookText,
} from "lucide-react";
import { RouteLink } from "@/components/handbook/route-link";
import {
  countLabel,
  notePath,
  stopPath,
  updatedLabel,
} from "@/features/preview/data";
import type {
  PreviewNote,
  PreviewStop,
  PreviewTour,
} from "@/features/preview/fixtures";
import { noteTypes } from "@/features/preview/note-types";
import { Cover, type CoverSource } from "./cover";
import type { ReactNode } from "react";

type TourSummary = Pick<
  PreviewTour,
  "id" | "title" | "description" | "duration" | "stopIds"
> & { cover?: CoverSource };
type StopSummary = Pick<PreviewStop, "id" | "title" | "description">;

export function TourCard({
  tour,
  noteCount,
}: {
  tour: TourSummary;
  noteCount: number;
}) {
  return (
    <article>
      <RouteLink
        href={`/tours/${tour.id}`}
        aria-label={tour.title}
        className="group block rounded-xl"
      >
        <Cover cover={tour.cover} eager />
        <div className="mt-4 flex items-center justify-between gap-4">
          <h2 className="text-[22px] leading-tight font-semibold tracking-[-0.035em] [overflow-wrap:anywhere] group-hover:text-accent-foreground">
            {tour.title}
          </h2>
          <ArrowUpRight
            aria-hidden="true"
            className="size-[18px] shrink-0 text-accent-foreground"
          />
        </div>
        <TourMetadata tour={tour} noteCount={noteCount} />
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
          {tour.description}
        </p>
      </RouteLink>
    </article>
  );
}

export function TourMetadata({
  tour,
  noteCount,
}: {
  tour: TourSummary;
  noteCount?: number;
}) {
  return (
    <ul
      aria-label="Tour information"
      className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] font-medium text-muted-foreground"
    >
      {tour.duration && (
        <li className="flex min-w-0 max-w-full items-center gap-1.5">
          <Clock3 aria-hidden="true" className="size-4 shrink-0" />
          <span className="min-w-0 [overflow-wrap:anywhere]">
            {tour.duration}
          </span>
        </li>
      )}
      <li className="flex items-center gap-1.5">
        <MapPin aria-hidden="true" className="size-4" />
        {countLabel(tour.stopIds.length, "stop")}
      </li>
      {noteCount !== undefined && (
        <li className="flex items-center gap-1.5">
          <NotebookText aria-hidden="true" className="size-4" />
          {countLabel(noteCount, "note")}
        </li>
      )}
    </ul>
  );
}

export function ItineraryTimeline({
  itinerary,
  tour,
  controls,
}: {
  controls?: (stop: StopSummary, index: number) => ReactNode;
  itinerary: { stop: StopSummary; count: number }[];
  tour: TourSummary;
}) {
  return (
    <ol className="mt-4" aria-label="Stops in itinerary order">
      {itinerary.map(({ stop, count }, index) => (
        <li
          key={stop.id}
          className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-3 pb-2 last:pb-0 sm:gap-4 before:absolute before:inset-y-0 before:left-[17px] before:w-px before:bg-border first:before:top-6 last:before:bottom-auto last:before:h-6"
        >
          <span
            aria-hidden="true"
            className="relative mt-3 flex size-9 items-center justify-center rounded-full border border-border bg-background text-sm font-semibold text-accent-foreground"
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <StopRow stop={stop} count={count} tour={tour} />
            {controls?.(stop, index)}
          </div>
        </li>
      ))}
    </ol>
  );
}

function StopRow({
  stop,
  count,
  tour,
}: {
  stop: StopSummary;
  count: number;
  tour: TourSummary;
}) {
  return (
    <RouteLink
      href={stopPath(stop.id, tour)}
      className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-3 motion-safe:transition-colors hover:bg-card sm:px-3"
    >
      <div>
        <h3 className="text-lg font-semibold tracking-tight [overflow-wrap:anywhere] group-hover:text-accent-foreground">
          {stop.title}
        </h3>
        <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
          {stop.description}
        </p>
        <p className="mt-2 text-[13px] font-medium text-accent-foreground">
          {countLabel(count, "note")}
        </p>
      </div>
      <ChevronRight
        aria-hidden="true"
        className="size-[18px] text-muted-foreground"
      />
    </RouteLink>
  );
}

export function NoteListItem({
  note,
  tour,
}: {
  note: Pick<PreviewNote, "id" | "title" | "type" | "excerpt" | "updated">;
  tour?: Pick<PreviewTour, "id">;
}) {
  return (
    <li className="border-b border-border last:border-0">
      <RouteLink
        href={notePath(note.id, tour)}
        aria-label={note.title}
        className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg px-2 py-4 motion-safe:transition-colors hover:bg-card sm:px-3"
      >
        <div>
          <p className="text-[13px] font-medium text-accent-foreground">
            {noteTypes[note.type]}
          </p>
          <h3 className="mt-1 text-lg leading-snug font-semibold tracking-tight [overflow-wrap:anywhere] group-hover:text-accent-foreground">
            {note.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
            {note.excerpt}
          </p>
          <time
            dateTime={note.updated}
            className="mt-2 block text-[13px] text-muted-foreground"
          >
            {updatedLabel(note.updated)}
          </time>
        </div>
        <ChevronRight
          aria-hidden="true"
          className="size-[18px] text-muted-foreground"
        />
      </RouteLink>
    </li>
  );
}
