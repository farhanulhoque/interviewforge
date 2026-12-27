/** Shown while a page's data loads. */
export default function Loading() {
  return (
    <div className="page" aria-busy="true" aria-label="Loading">
      <div className="skeleton" style={{ height: 14, width: 120, marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 44, width: "min(520px, 80%)", marginBottom: 14 }} />
      <div className="skeleton" style={{ height: 18, width: "min(420px, 70%)", marginBottom: 36 }} />
      <div className="tiles">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 104, borderRadius: 20 }} />
        ))}
      </div>
      <div className="skeleton" style={{ height: 260, borderRadius: 20, marginTop: 20 }} />
    </div>
  );
}
