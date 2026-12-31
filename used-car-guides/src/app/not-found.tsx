import Link from "next/link";

export default function NotFound() {
  return (
    <div className="wrap py-24 md:py-36">
      <h1 className="display max-w-3xl">We can&rsquo;t find that page</h1>
      <p className="mt-5 max-w-xl text-lg text-muted">The guide may have moved, or the address has a typo.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/guides" className="button">Browse buying guides</Link>
        <Link href="/search" className="button button-quiet">Search</Link>
      </div>
    </div>
  );
}
