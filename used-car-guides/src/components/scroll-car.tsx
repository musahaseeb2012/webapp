/** A small car that drives along the header line as you scroll. Pure CSS: browsers without scroll timelines don't show it. */
export function ScrollCar() {
  return (
    <div aria-hidden="true" className="scroll-road">
      <svg viewBox="0 0 60 24" className="scroll-car">
        <path d="M2 19V13C2 11 4 10 7 9.5L14 4C16 2.6 18 2 21 2H31C34 2 36 3 38 4.5L45 9.5C52 10 57 11.5 58 14V19Z" fill="var(--color-lamp)" />
        <path d="M13 9.5 17 6C18 5 19 4.7 21 4.7H26V9.5ZM28.5 9.5V4.7H31C33 4.7 34.5 5.3 36 6.3L40.5 9.5Z" fill="var(--color-ground)" />
        {[14, 46].map((x) => (
          <g key={x} transform={`translate(${x} 19)`}>
            <g className="scroll-wheel"><circle r="4.75" fill="#050607" stroke="var(--color-ink)" strokeWidth="1.25" /><path d="M-3 0H3M0-3V3" stroke="var(--color-ink)" /></g>
          </g>
        ))}
      </svg>
    </div>
  );
}
