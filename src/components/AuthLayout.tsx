import { Target } from "lucide-react";

/** Two-panel layout for the sign-in screens: a brand panel and the form. */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="auth">
      <div className="auth-art">
        <div className="who">
          <div className="who-avatar speaking">
            <Target size={17} />
          </div>
          <div>
            <div className="who-name">Interviewer</div>
            <div className="who-role">Follow-up</div>
          </div>
        </div>
        <p className="auth-quote">
          “You said the launch went well. <em>How do you know?</em>”
        </p>
        <p style={{ color: "var(--stage-muted)", maxWidth: "42ch" }}>
          The question that sinks most answers. Practise until you have a number for it.
        </p>
      </div>
      <div className="auth-panel">{children}</div>
    </div>
  );
}
