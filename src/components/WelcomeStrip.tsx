/** First-run explainer on the practice page, shown until the first session exists. */
export function WelcomeStrip() {
  return (
    <section className="card welcome-strip rise rise-1" aria-label="How a session works">
      <div>
        <span className="n">1</span>
        <strong>Set it up below</strong>
        <p>Track, level, company bar and role. It takes ten seconds.</p>
      </div>
      <div>
        <span className="n">2</span>
        <strong>Answer out loud</strong>
        <p>Press the mic and talk it through, like you would in the room. Aim for two to four minutes.</p>
      </div>
      <div>
        <span className="n">3</span>
        <strong>Read the write-up, take the follow-up</strong>
        <p>Scores per rubric area, what a stronger answer sounds like, then the question they&apos;d ask next.</p>
      </div>
    </section>
  );
}
