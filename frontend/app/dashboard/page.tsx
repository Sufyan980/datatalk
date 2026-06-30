"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { getAuthToken, clearAuthToken, listDatasets, DatasetSummary } from "@/lib/api";
import { StatCard } from "@/components/StatCard";
import { DatasetCard } from "@/components/DatasetCard";
import { DashboardSkeleton } from "@/components/Skeletons";

export default function DashboardPage() {
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);
  const [datasets, setDatasets] = useState<DatasetSummary[] | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.push("/login");
      return;
    }
    setEmail(localStorage.getItem("datatalk_email"));

    listDatasets()
      .then(setDatasets)
      .catch(() => setLoadError(true));
  }, [router]);

  function handleLogout() {
    clearAuthToken();
    router.push("/login");
  }

  // While we're confirming auth or still fetching datasets, show a skeleton
  // that mirrors the real layout instead of a blank "Loading..." screen -
  // this avoids the page visually jumping once content actually arrives.
  const isLoading = !email || (datasets === null && !loadError);

  const totalRows = datasets?.reduce((sum, d) => sum + (d.row_count ?? 0), 0) ?? 0;

  return (
    <main className="min-h-screen bg-bg">
      <nav className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent">
            <span className="w-2 h-2 rounded-[2px] bg-white" />
          </span>
          <span className="font-display text-text-primary font-semibold tracking-tight">
            DataTalk
          </span>
        </div>
        <div className="flex items-center gap-4">
          {email && (
            <span className="text-sm text-text-secondary hidden sm:inline">{email}</span>
          )}
          <button
            onClick={handleLogout}
            className="text-sm text-text-secondary hover:text-text-primary transition-colors"
          >
            Log out
          </button>
        </div>
      </nav>

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <div className="max-w-5xl mx-auto px-6 py-10">
          <div
            className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            style={{ animation: "fadeup 0.4s ease-out" }}
          >
            <div>
              <h1 className="font-display text-2xl font-semibold text-text-primary mb-1">
                Welcome back
              </h1>
              <p className="text-text-secondary text-sm">
                Here&apos;s an overview of your workspace.
              </p>
            </div>
            {datasets && datasets.length > 0 && (
              <Link
                href="/upload"
                className="bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg px-4 py-2.5 transition-colors shadow-lg shadow-accent/20 self-start sm:self-auto whitespace-nowrap"
              >
                + Upload dataset
              </Link>
            )}
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8"
            style={{ animation: "fadeup 0.4s ease-out 0.05s both" }}
          >
            <StatCard
              label="Datasets"
              value={datasets ? String(datasets.length) : "0"}
              glowColor="var(--color-accent)"
            />
            <StatCard
              label="Total rows"
              value={datasets ? totalRows.toLocaleString() : "0"}
              glowColor="var(--color-data)"
            />
            <StatCard label="Questions asked" value="0" glowColor="var(--color-violet)" />
          </div>

          {/* Dataset list, or empty state if none yet */}
          {loadError && (
            <div className="glow-card rounded-2xl px-8 py-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-error/15 flex items-center justify-center mx-auto mb-4">
                <span className="text-error text-lg">!</span>
              </div>
              <h2 className="font-display text-lg font-semibold text-text-primary mb-1.5">
                Couldn&apos;t load your datasets
              </h2>
              <p className="text-text-secondary text-sm mb-6">
                Something went wrong on our end. Try refreshing the page.
              </p>
              <button
                onClick={() => window.location.reload()}
                className="bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors"
              >
                Refresh
              </button>
            </div>
          )}

          {!loadError && datasets && datasets.length === 0 && (
            <Link
              href="/upload"
              className="block glow-card rounded-2xl px-8 py-16 text-center hover:border-border-strong transition-colors"
              style={{ animation: "fadeup 0.4s ease-out 0.1s both" }}
            >
              <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center mx-auto mb-4">
                <span className="w-3 h-3 rounded-[3px] bg-accent" />
              </div>
              <h2 className="font-display text-lg font-semibold text-text-primary mb-1.5">
                Upload your first dataset
              </h2>
              <p className="text-text-secondary text-sm max-w-sm mx-auto mb-6">
                Bring a spreadsheet or connect a database, and start asking
                questions in plain English.
              </p>
              <span className="inline-block bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg px-5 py-2.5 transition-colors">
                + Upload dataset
              </span>
            </Link>
          )}

          {!loadError && datasets && datasets.length > 0 && (
            <div
              className="space-y-2.5"
              style={{ animation: "fadeup 0.4s ease-out 0.1s both" }}
            >
              <h2 className="text-text-secondary text-sm font-medium mb-3">
                Your datasets
              </h2>
              {datasets.map((dataset) => (
                <DatasetCard key={dataset.id} dataset={dataset} />
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

