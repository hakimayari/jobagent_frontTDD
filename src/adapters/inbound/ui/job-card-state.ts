export function toggleExpandedJob(currentId: number | null, clickedId: number): number | null {
  return currentId === clickedId ? null : clickedId;
}
