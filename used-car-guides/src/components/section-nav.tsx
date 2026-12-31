/** Jump links: a sticky list on large screens, a collapsible one on small screens. */
export function SectionNav({ sections }: { sections: { id: string; label: string }[] }) {
  const links = (
    <ul className="text-[0.95rem] text-muted">
      {sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="block py-2 hover:text-ink">{s.label}</a></li>)}
    </ul>
  );
  return (
    <nav aria-label="In this guide">
      <details className="mb-10 rounded-md bg-panel px-5 py-3.5 lg:hidden">
        <summary className="font-semibold">In this guide</summary>
        <div className="pt-2">{links}</div>
      </details>
      <div className="sticky top-24 hidden border-t border-line pt-7 lg:block">{links}</div>
    </nav>
  );
}
