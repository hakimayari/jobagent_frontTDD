import type { Search } from '../../../domain/search';

type SearchRunSnapshot = Pick<Search, 'status' | 'lastRunAt'>;

export function isSearchRunComplete(
  search: SearchRunSnapshot | undefined,
  previousLastRunAt: string | null,
  observedRunning: boolean,
): boolean {
  if (!search) return true;
  if (search.status === 'running') return false;
  if (search.status === 'error') return true;
  return observedRunning || search.lastRunAt !== previousLastRunAt;
}
