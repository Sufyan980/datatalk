/**
 * AuthShell - shared wrapper for login and signup pages.
 * Ambient data-grid background + brand mark. Form itself stays minimal
 * per the product spec (single column, centered, no distractions) -
 * the premium feel comes from the atmosphere and micro-polish, not clutter.
 */
export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative min-h-screen bg-bg flex items-center justify-center px-4 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(var(--color-border-strong) 1px, transparent 1px), linear-gradient(90deg, var(--color-border-strong) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          animation: "driftgrid 40s linear infinite",
        }}
      />
      {/* Ambient accent glow, off-center, like the reference dashboards' corner glows */}
      <div
        aria-hidden="true"
        className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full opacity-[0.12] blur-3xl"
        style={{ background: "var(--color-accent)" }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 50% at 50% 40%, transparent 0%, var(--color-bg) 75%)",
        }}
      />

      <div
        className="relative w-full max-w-sm"
        style={{ animation: "fadeup 0.5s ease-out" }}
      >
        <div className="flex items-center gap-2 mb-10 justify-center">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent">
            <span className="w-2 h-2 rounded-[2px] bg-white animate-[cellpulse_2s_ease-in-out_infinite]" />
          </span>
          <span className="text-text-primary font-display font-semibold tracking-tight text-lg">
            DataTalk
          </span>
        </div>

        <div className="glow-card rounded-2xl p-8 shadow-2xl shadow-black/40">
          {children}
        </div>
      </div>
    </main>
  );
}

