import Link from "next/link";

export const metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <div className="page">
      <div className="center">
        <div className="big-num">404</div>
        <h1 className="display">That page isn&apos;t here.</h1>
        <p className="lede">It may have been deleted, or the link may be wrong.</p>
        <Link href="/" className="btn">
          Back to practice
        </Link>
      </div>
    </div>
  );
}
