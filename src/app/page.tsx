import { Compass } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
      <h1 className="flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
        <Compass aria-hidden="true" className="size-8 text-accent-foreground" />
        guide.
      </h1>
      <p className="mt-3 text-muted-foreground">
        Your personal field handbook.
      </p>
    </main>
  );
}
