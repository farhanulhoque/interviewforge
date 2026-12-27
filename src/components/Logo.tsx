/** The InterviewForge mark: a speech bubble struck into a spark. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg className="brand-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <defs>
        <linearGradient id="if-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#d9480f" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="url(#if-g)" />
      <path
        d="M9 10.5c0-1.4 1.1-2.5 2.5-2.5h9c1.4 0 2.5 1.1 2.5 2.5v7c0 1.4-1.1 2.5-2.5 2.5h-5.2L11 23.6V20h0c-1.1 0-2-.9-2-2v-7.5Z"
        fill="#fff"
      />
      <path d="M16.6 10.4 13.4 15h2.6l-.9 3.6 3.4-4.8h-2.7l.8-3.4Z" fill="#d9480f" />
    </svg>
  );
}

export function Logo() {
  return (
    <>
      <LogoMark />
      <span>
        Interview<b>Forge</b>
      </span>
    </>
  );
}
