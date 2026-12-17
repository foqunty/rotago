// Every page reads the language cookie, so every route is dynamic: without this file a tap on the bottom bar waited for
// the server with nothing on screen. With it Next.js prefetches this shell and swaps it in at once.
export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-5 pt-8 pb-32" role="status" aria-label="Yükleniyor">
      <div className="h-8 w-48 rounded-lg bg-sage motion-safe:animate-pulse" />
      <div className="mt-3 h-4 w-72 max-w-full rounded bg-sage/70 motion-safe:animate-pulse" />
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-40 rounded-2xl bg-sage/60 motion-safe:animate-pulse" />)}
      </div>
    </div>
  );
}
