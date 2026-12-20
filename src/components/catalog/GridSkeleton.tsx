// Placeholder shown while a catalog route loads: same grid as the real page.
export default function GridSkeleton({
  count = 12,
  title = true,
}: {
  count?: number;
  title?: boolean;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12" role="status" aria-label="Ачаалж байна">
      {title && (
        <div className="mb-8 space-y-3">
          <div className="skeleton h-4 w-24 rounded" />
          <div className="skeleton h-10 w-64 rounded-lg" />
        </div>
      )}
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="space-y-2">
            <div className="skeleton aspect-[2/3] w-full rounded-2xl" />
            <div className="skeleton h-4 w-3/4 rounded" />
            <div className="skeleton h-3 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}
