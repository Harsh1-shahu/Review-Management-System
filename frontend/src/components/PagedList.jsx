import { Button, LoadingBlock, ErrorState, EmptyState } from './ui';

/** Renders the loading / error / empty / list / "load more" states for a usePaged result. */
export default function PagedList({ paged, empty, children, rows = 4 }) {
  const { items, loading, error, loadMore, loadingMore, hasMore, moreError, reload } = paged;
  if (loading && items.length === 0) return <LoadingBlock rows={rows} />;
  if (error && items.length === 0) return <ErrorState message={error} onRetry={reload} />;
  if (items.length === 0) return <EmptyState {...empty} />;
  return (
    <>
      <div className="stack">{items.map(children)}</div>
      {moreError && <p className="field-error center">{moreError}</p>}
      {hasMore && (
        <Button variant="soft" block loading={loadingMore} onClick={loadMore} className="load-more">Load more</Button>
      )}
    </>
  );
}
