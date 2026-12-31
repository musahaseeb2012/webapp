/** Native checkboxes: usable on a phone while standing next to the car, with no JavaScript. */
export function InspectionList({ items }: { items: string[] }) {
  return (
    <ul className="max-w-2xl border-t border-line">
      {items.map((item) => (
        <li key={item} className="border-b border-line">
          <label className="flex gap-4 py-4 has-checked:text-muted">
            <input type="checkbox" className="tick mt-0.5 size-5 shrink-0 accent-lamp" />
            <span>{item}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}
