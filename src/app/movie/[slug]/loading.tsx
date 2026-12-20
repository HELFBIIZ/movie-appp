import GridSkeleton from '@/components/catalog/GridSkeleton';

export default function Loading() {
  return (
    <div role="status" aria-label="Ачаалж байна">
      <div className="skeleton h-[32rem] w-full" />
      <GridSkeleton count={6} title={false} />
    </div>
  );
}
