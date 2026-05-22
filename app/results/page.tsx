"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import type { PresenceResult } from "../api/check-presence/route";

function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 70 ? "text-green-400" : score >= 40 ? "text-yellow-400" : "text-red-400";
  const label = score >= 70 ? "Good" : score >= 40 ? "Needs work" : "Critical";
  return (
    <div className="flex flex-col items-center">
      <div className={`text-6xl font-bold ${color}`}>{score}</div>
      <div className="text-gray-400 text-sm mt-1">{label}</div>
    </div>
  );
}

function CategoryBar({
  label,
  score,
  weight,
}: {
  label: string;
  score: number;
  weight: string;
}) {
  const color =
    score >= 70 ? "bg-green-500" : score >= 40 ? "bg-yellow-500" : "bg-red-500";
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-gray-300">{label}</span>
        <span className="text-gray-500 text-xs">{weight} of score</span>
      </div>
      <div className="h-2 bg-gray-800 rounded-full">
        <div
          className={`h-2 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}

function AITool({
  title,
  description,
  type,
  context,
}: {
  title: string;
  description: string;
  type: string;
  context: { name: string; city: string; trade: string };
}) {
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setLoading(true);
    setResult("");
    const res = await fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, ...context }),
    });
    const data = await res.json();
    setResult(data.result ?? "Something went wrong.");
    setLoading(false);
  }

  async function copy() {
    await navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <div className="mb-3">
        <h3 className="font-semibold text-white">{title}</h3>
        <p className="text-gray-500 text-sm mt-0.5">{description}</p>
      </div>
      {result ? (
        <div className="mt-3">
          <div className="bg-gray-800 rounded-lg p-4 text-sm text-gray-200 whitespace-pre-wrap">
            {result}
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={copy}
              className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
            <button
              onClick={generate}
              className="text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg transition-colors"
            >
              Regenerate
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={generate}
          disabled={loading}
          className="bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          {loading ? "Generating..." : "Generate"}
        </button>
      )}
    </div>
  );
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const name = searchParams.get("name") ?? "";
  const city = searchParams.get("city") ?? "";
  const trade = searchParams.get("trade") ?? "";

  const [data, setData] = useState<PresenceResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!name || !city || !trade) return;
    fetch(`/api/check-presence?name=${encodeURIComponent(name)}&city=${encodeURIComponent(city)}&trade=${encodeURIComponent(trade)}`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setError("Failed to check your presence. Please try again."));
  }, [name, city, trade]);

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-red-400">{error}</p>
        <button onClick={() => router.push("/")} className="mt-4 text-orange-400 underline">
          Try again
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex flex-col items-center justify-center py-32 gap-4">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-400">Checking your online presence...</p>
      </div>
    );
  }

  const context = { name, city, trade };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <button
        onClick={() => router.push("/")}
        className="text-gray-500 hover:text-gray-300 text-sm mb-8 flex items-center gap-1 transition-colors"
      >
        ← Check another business
      </button>

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">
          {data.found ? data.name : name}
        </h1>
        <p className="text-gray-500 text-sm mt-1">
          {trade} · {city}
          {data.address ? ` · ${data.address}` : ""}
        </p>
        {!data.found && (
          <div className="mt-3 bg-red-950 border border-red-800 text-red-300 text-sm px-4 py-3 rounded-lg">
            We couldn&apos;t find your business on Google. You may not have a Google Business Profile yet — that&apos;s the #1 thing to fix.
          </div>
        )}
      </div>

      {/* Overall score */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 mb-6 flex flex-col items-center">
        <p className="text-gray-400 text-sm mb-4 uppercase tracking-wide text-xs font-semibold">
          Overall presence score
        </p>
        <ScoreRing score={data.overall} />
        <p className="text-gray-500 text-sm mt-4 text-center max-w-xs">
          {data.overall >= 70
            ? "Your online presence is solid. Small improvements can still win more jobs."
            : data.overall >= 40
            ? "You have some presence but competitors with better profiles are winning jobs you could have."
            : "Most potential customers can't find or trust you online. The fixes below are high-impact."}
        </p>
      </div>

      {/* Category breakdown */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-6">
        <h2 className="font-semibold text-white mb-5">Score breakdown</h2>
        <div className="flex flex-col gap-4">
          <CategoryBar label="Google profile completeness" score={data.scores.googleProfile} weight="35%" />
          <CategoryBar label="Reviews & rating" score={data.scores.reviews} weight="35%" />
          <CategoryBar label="Website" score={data.scores.website} weight="20%" />
          <CategoryBar label="Contact info & hours" score={data.scores.contactInfo} weight="10%" />
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <Stat label="Google rating" value={data.rating ? `${data.rating} ★` : "None"} good={data.rating !== null && data.rating >= 4} />
          <Stat label="Review count" value={data.reviewCount !== null ? String(data.reviewCount) : "None"} good={data.reviewCount !== null && data.reviewCount >= 10} />
          <Stat label="Website" value={data.hasWebsite ? "Yes" : "No"} good={data.hasWebsite} />
          <Stat label="Photos" value={data.hasPhotos ? "Yes" : "No"} good={data.hasPhotos} />
        </div>
      </div>

      {/* Top priorities */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-8">
        <h2 className="font-semibold text-white mb-4">Top 3 things to fix</h2>
        <ol className="flex flex-col gap-3">
          {data.priorities.map((p, i) => (
            <li key={i} className="flex gap-3 items-start">
              <span className="bg-orange-500 text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span className="text-gray-300 text-sm">{p}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* AI tools */}
      <div>
        <h2 className="font-semibold text-white mb-2">Fix it now — AI tools</h2>
        <p className="text-gray-500 text-sm mb-5">
          Generate copy you can use immediately. Click generate, copy, and paste.
        </p>
        <div className="flex flex-col gap-4">
          <AITool
            title="Google Business description"
            description="Ready to paste into your Google Business profile"
            type="google-description"
            context={context}
          />
          <AITool
            title="Review request text"
            description="SMS you can send to past customers asking for a review"
            type="review-request"
            context={context}
          />
          <AITool
            title="About Us paragraph"
            description="For your website or Facebook page"
            type="about-us"
            context={context}
          />
          <AITool
            title="Services list"
            description="List of services to add to your Google profile or website"
            type="services-list"
            context={context}
          />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, good }: { label: string; value: string; good: boolean }) {
  return (
    <div className="bg-gray-800 rounded-lg px-4 py-3 flex justify-between items-center">
      <span className="text-gray-400 text-sm">{label}</span>
      <span className={`text-sm font-medium ${good ? "text-green-400" : "text-red-400"}`}>
        {value}
      </span>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <Suspense>
        <ResultsContent />
      </Suspense>
    </div>
  );
}
