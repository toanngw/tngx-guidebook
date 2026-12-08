import { ChevronRight, Plus } from "lucide-react";
import { PageContainer } from "@/components/handbook/layout";
import { Breadcrumb, EmptyState, PageHeader } from "@/components/handbook/page";
import { RouteLink } from "@/components/handbook/route-link";
import { buttonClass } from "@/components/ui/button";
import { countLabel } from "@/features/preview/data";
import { handbookSession } from "@/features/management/data";

export default async function StopLibrary({
  searchParams,
}: PageProps<"/stops">) {
  const { db, owner } = await handbookSession();
  const { data, error } = await db
    .from("stops")
    .select("id,title,description,tour_stops(count),notes(count)")
    .eq("owner_id", owner)
    .order("title")
    .order("id");
  if (error) throw new Error("Could not load the stop library.");
  const { notice } = await searchParams;
  return (
    <PageContainer width="detail" className="pt-5 sm:pt-8">
      <Breadcrumb href="/" label="Explore" />
      <PageHeader
        title="Stop library"
        description="Keep one stop in your library and reuse it across tours."
        actions={
          <RouteLink className={buttonClass()} href="/stops/new">
            <Plus aria-hidden="true" className="size-4" />
            New stop
          </RouteLink>
        }
      />
      {(notice === "deleted" || notice === "stop-cleanup") && (
        <p role="status" className="mt-4 text-sm text-accent-foreground">
          {notice === "deleted"
            ? "Stop deleted."
            : "Stop deleted. Some note image cleanup couldn’t be confirmed."}
        </p>
      )}
      <div className="mt-7 border-t border-border">
        {data.length ? (
          <ul>
            {data.map((stop) => (
              <li
                key={stop.id}
                className="border-b border-border last:border-0"
              >
                <RouteLink
                  href={`/stops/${stop.id}`}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-lg px-2 py-4 hover:bg-card"
                >
                  <div className="[overflow-wrap:anywhere]">
                    <h2 className="text-lg font-semibold group-hover:text-accent-foreground">
                      {stop.title}
                    </h2>
                    {stop.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {stop.description}
                      </p>
                    )}
                    <p className="mt-2 text-sm text-muted-foreground">
                      {countLabel(stop.tour_stops[0]?.count ?? 0, "tour")} ·{" "}
                      {countLabel(stop.notes[0]?.count ?? 0, "note")}
                    </p>
                  </div>
                  <ChevronRight
                    aria-hidden="true"
                    className="size-4 text-muted-foreground"
                  />
                </RouteLink>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-5">
            <EmptyState title="No stops yet">
              Create a stop here or from a tour’s itinerary.
            </EmptyState>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
