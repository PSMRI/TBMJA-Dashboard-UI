export function SourceChip({ dataset }: { dataset: string }) {
  return (
    <span className="inline-flex items-center rounded-sm bg-base px-2 py-0.5 font-mono text-[10px] text-ink-3">
      {dataset}
    </span>
  );
}
