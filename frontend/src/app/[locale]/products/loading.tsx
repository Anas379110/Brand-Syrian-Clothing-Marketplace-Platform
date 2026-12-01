export default function Loading() {
  return (
    <div className="animate-pulse">
      <div className="bg-souk-sand/50 h-[420px]" />
      <div className="max-w-6xl mx-auto px-4 pt-16 space-y-10">
        <div className="h-8 w-48 bg-souk-sand rounded-full" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {Array.from({length: 8}, (_, i) => (
            <div key={i} className="rounded-3xl ring-1 ring-souk-sand/60 overflow-hidden">
              <div className="aspect-[4/3] bg-souk-sand/60" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 bg-souk-sand/80 rounded-full" />
                <div className="h-4 w-1/2 bg-souk-sand/60 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
