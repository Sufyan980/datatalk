import Link from "next/link";
import { HeroDemo } from "@/components/HeroDemo";

export default function LandingPage() {
  return (
    <main className="relative min-h-screen bg-bg overflow-hidden">
      {/* Ambient glow, anchored top-right, consistent with the app's established atmosphere */}
      <div
        aria-hidden="true"
        className="absolute -top-40 -right-40 w-[600px] h-[600px] rounded-full opacity-[0.10] blur-3xl pointer-events-none"
        style={{ background: "var(--color-accent)" }}
      />
      <div
        aria-hidden="true"
        className="absolute top-[40vh] -left-40 w-[500px] h-[500px] rounded-full opacity-[0.06] blur-3xl pointer-events-none"
        style={{ background: "var(--color-violet)" }}
      />

      <Nav />
      <Hero />
      <TrustLine />
      <HowItWorks />
      <Features />
      <FinalCta />
      <Footer />
    </main>
  );
}

function Nav() {
  return (
    <nav className="relative z-10 max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent">
          <span className="w-2 h-2 rounded-[2px] bg-white" />
        </span>
        <span className="font-display text-text-primary font-semibold tracking-tight">
          DataTalk
        </span>
      </div>
      <div className="flex items-center gap-3">
        <Link
          href="/login"
          className="text-sm text-text-secondary hover:text-text-primary transition-colors px-3 py-2"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="text-sm bg-accent hover:bg-accent-hover text-white font-medium rounded-lg px-4 py-2 transition-colors shadow-lg shadow-accent/20"
        >
          Sign up free
        </Link>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <section className="relative z-10 max-w-6xl mx-auto px-6 pt-12 pb-24 sm:pt-20">
      <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-12 items-center">
        <div style={{ animation: "fadeup 0.6s ease-out" }}>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-data bg-data/10 border border-data/20 rounded-full px-3 py-1 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-data" />
            Now in early access
          </span>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.2rem] font-semibold text-text-primary leading-[1.1] tracking-tight mb-6">
            Ask your data a question.
            <br />
            Get a straight answer.
          </h1>
          <p className="text-text-secondary text-lg leading-relaxed mb-8 max-w-lg">
            Upload a spreadsheet or connect a database, type your question in
            plain English, and DataTalk finds the answer. No SQL, no
            dashboards to configure, no analyst on standby.
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/signup"
              className="bg-accent hover:bg-accent-hover text-white font-medium rounded-lg px-6 py-3 text-sm transition-colors shadow-lg shadow-accent/25"
            >
              Start asking questions
            </Link>
            <Link
              href="#how-it-works"
              className="text-text-secondary hover:text-text-primary text-sm font-medium transition-colors"
            >
              See how it works ↓
            </Link>
          </div>
        </div>

        <div style={{ animation: "fadeup 0.6s ease-out 0.1s both" }}>
          <HeroDemo />
        </div>
      </div>
    </section>
  );
}

function TrustLine() {
  return (
    <section className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
      <p className="text-center text-sm text-text-muted">
        Built for the people who run the spreadsheet, not the database —
        operators, founders, and finance teams without a dedicated analyst.
      </p>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      verb: "Upload",
      description:
        "Bring a CSV, an Excel file, or connect a live database. DataTalk reads the structure automatically.",
    },
    {
      verb: "Ask",
      description:
        "Type a question the way you'd ask a colleague — \"what were our top products in March?\"",
    },
    {
      verb: "Understand",
      description:
        "Get a plain-English answer with the chart or table behind it, plus the exact query if you want to check it.",
    },
  ];

  return (
    <section id="how-it-works" className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
      <div className="text-center mb-14">
        <h2 className="font-display text-3xl font-semibold text-text-primary mb-3">
          From raw data to an answer in three steps
        </h2>
        <p className="text-text-secondary max-w-md mx-auto">
          No setup tutorials. No query language to learn.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-6">
        {steps.map((step) => (
          <div key={step.verb} className="glow-card rounded-2xl p-6">
            <h3 className="font-display text-xl font-semibold text-text-primary mb-2">
              {step.verb}
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const features = [
    {
      title: "Plain-English questions",
      description:
        "Ask the way you'd ask a person. DataTalk translates your question into the right query behind the scenes.",
      glow: "var(--color-accent)",
    },
    {
      title: "See the chart, not just the number",
      description:
        "Every answer that benefits from a visual gets one automatically — bar, line, or table, picked for the data.",
      glow: "var(--color-data)",
    },
    {
      title: "Check the work",
      description:
        "Every answer comes with the underlying query, so your team can verify exactly how the number was produced.",
      glow: "var(--color-violet)",
    },
    {
      title: "Your data stays yours",
      description:
        "Queries run against your own connected data. Nothing is used to train models, and access is scoped to your account.",
      glow: "var(--color-success)",
    },
  ];

  return (
    <section className="relative z-10 max-w-6xl mx-auto px-6 pb-24">
      <div className="grid sm:grid-cols-2 gap-5">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="glow-card rounded-2xl p-6 hover:border-border-strong transition-colors"
            style={{ "--glow-color": feature.glow } as React.CSSProperties}
          >
            <h3 className="font-display text-lg font-semibold text-text-primary mb-2">
              {feature.title}
            </h3>
            <p className="text-text-secondary text-sm leading-relaxed">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="relative z-10 max-w-4xl mx-auto px-6 pb-24">
      <div className="glow-card rounded-3xl px-8 py-16 text-center">
        <h2 className="font-display text-3xl sm:text-4xl font-semibold text-text-primary mb-4">
          Your next answer is one question away.
        </h2>
        <p className="text-text-secondary mb-8 max-w-md mx-auto">
          Connect a dataset and ask your first question in under two minutes.
        </p>
        <Link
          href="/signup"
          className="inline-block bg-accent hover:bg-accent-hover text-white font-medium rounded-lg px-7 py-3.5 text-sm transition-colors shadow-lg shadow-accent/25"
        >
          Create your free account
        </Link>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="relative z-10 max-w-6xl mx-auto px-6 py-8 border-t border-border flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className="flex items-center justify-center w-5 h-5 rounded-md bg-accent">
          <span className="w-1.5 h-1.5 rounded-[1px] bg-white" />
        </span>
        <span className="text-text-secondary text-sm">DataTalk</span>
      </div>
      <p className="text-text-muted text-xs">Talk to your data.</p>
    </footer>
  );
}

