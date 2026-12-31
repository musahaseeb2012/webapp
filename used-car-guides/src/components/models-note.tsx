/** Where the model list comes from and how far to trust it. */
export function ModelsNote() {
  return (
    <p className="mt-10 max-w-3xl border-l-2 border-edge pl-4 text-sm text-muted">
      Based on US government vehicle records (NHTSA), tidied by hand and checked against 2027 lineup news in December 2026.
      Engine versions are grouped under one model name. A year can be missing or out by one, so confirm a specific car by its VIN.
      Only models marked &ldquo;Full guide&rdquo; have been reviewed here.
    </p>
  );
}
