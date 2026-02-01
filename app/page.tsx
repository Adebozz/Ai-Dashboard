"use client";

import { useMemo, useState } from "react";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || "http://127.0.0.1:8000";

type Profile = {
  shape: [number, number];
  columns: string[];
  numeric_columns: string[];
  categorical_columns: string[];
  missing_values: Record<string, number>;
  preview: Record<string, any>[];
  correlation: Record<string, Record<string, number>>;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [uploadMsg, setUploadMsg] = useState<string>("");
  const [profile, setProfile] = useState<Profile | null>(null);

  const [insights, setInsights] = useState<string>("");
  const [question, setQuestion] = useState<string>("");
  const [answer, setAnswer] = useState<string>("");

  const [loadingUpload, setLoadingUpload] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingInsights, setLoadingInsights] = useState(false);
  const [loadingAsk, setLoadingAsk] = useState(false);

  const missingTop = useMemo(() => {
    if (!profile) return [];
    return Object.entries(profile.missing_values)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);
  }, [profile]);

  async function handleUpload() {
    if (!file) return;

    setLoadingUpload(true);
    setUploadMsg("");
    setProfile(null);
    setInsights("");
    setAnswer("");

    try {
      const fd = new FormData();
      fd.append("file", file);

      const res = await fetch(`${API_BASE}/upload`, {
        method: "POST",
        body: fd,
      });

      const text = await res.text();
      if (!res.ok) throw new Error(text);

      const json = JSON.parse(text);
      setUploadMsg(`✅ Uploaded: ${json.filename} (${json.rows} rows, ${json.cols} cols)`);
    } catch (e: any) {
      setUploadMsg(`❌ Upload failed: ${e?.message || "Unknown error"}`);
    } finally {
      setLoadingUpload(false);
    }
  }

  async function handleProfile() {
    setLoadingProfile(true);
    try {
      const res = await fetch(`${API_BASE}/profile`);
      const text = await res.text();
      if (!res.ok) throw new Error(text);
      setProfile(JSON.parse(text));
    } catch (e: any) {
      alert(`Profile error: ${e?.message || "Unknown error"}`);
    } finally {
      setLoadingProfile(false);
    }
  }

  async function handleInsights() {
    setLoadingInsights(true);
    setInsights("");
    try {
      const res = await fetch(`${API_BASE}/insights`);
      const text = await res.text();
      if (!res.ok) throw new Error(text);
      const json = JSON.parse(text);
      setInsights(json.insights || "");
    } catch (e: any) {
      alert(`Insights error: ${e?.message || "Unknown error"}`);
    } finally {
      setLoadingInsights(false);
    }
  }

  async function handleAsk() {
    if (!question.trim()) return;
    setLoadingAsk(true);
    setAnswer("");
    try {
      const res = await fetch(
        `${API_BASE}/ask?question=${encodeURIComponent(question)}`,
        { method: "POST" }
      );
      const text = await res.text();
      if (!res.ok) throw new Error(text);
      const json = JSON.parse(text);
      setAnswer(json.answer || "");
    } catch (e: any) {
      alert(`Ask error: ${e?.message || "Unknown error"}`);
    } finally {
      setLoadingAsk(false);
    }
  }

  return (
    <main className="min-h-screen bg-zinc-950 text-zinc-50">
      <div className="mx-auto max-w-5xl px-4 py-10">
        <header className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">
            AI Data Analyst Copilot
          </h1>
          <p className="mt-2 text-zinc-300">
            Upload a CSV → auto profile → LLM insights → ask questions.
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Backend: <span className="font-mono">{API_BASE}</span>
          </p>
        </header>

        {/* Upload */}
        <section className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="text-lg font-medium">1) Upload CSV</h2>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="file"
              accept=".csv"
              className="block w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />

            <button
              onClick={handleUpload}
              disabled={!file || loadingUpload}
              className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 disabled:opacity-40"
            >
              {loadingUpload ? "Uploading..." : "Upload"}
            </button>

            <button
              onClick={handleProfile}
              disabled={loadingProfile}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-50 disabled:opacity-40"
            >
              {loadingProfile ? "Loading..." : "Fetch Profile"}
            </button>

            <button
              onClick={handleInsights}
              disabled={loadingInsights}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-50 disabled:opacity-40"
            >
              {loadingInsights ? "Thinking..." : "Generate Insights"}
            </button>
          </div>

          {uploadMsg && (
            <p className="mt-3 text-sm text-zinc-200">{uploadMsg}</p>
          )}
        </section>

        {/* Profile */}
        <section className="mt-6 grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h2 className="text-lg font-medium">2) Dataset Profile</h2>

            {!profile ? (
              <p className="mt-3 text-sm text-zinc-400">
                Upload a CSV and click <span className="font-medium">Fetch Profile</span>.
              </p>
            ) : (
              <div className="mt-4 space-y-3 text-sm">
                <div className="flex flex-wrap gap-2">
                  <Badge label={`Rows: ${profile.shape[0]}`} />
                  <Badge label={`Cols: ${profile.shape[1]}`} />
                  <Badge label={`Numeric: ${profile.numeric_columns.length}`} />
                  <Badge label={`Categorical: ${profile.categorical_columns.length}`} />
                </div>

                <div>
                  <p className="font-medium text-zinc-200">Top missing columns</p>
                  <div className="mt-2 space-y-1">
                    {missingTop.map(([col, n]) => (
                      <div key={col} className="flex items-center justify-between">
                        <span className="truncate pr-3 text-zinc-300">{col}</span>
                        <span className="font-mono text-zinc-400">{n}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="font-medium text-zinc-200">Columns</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {profile.columns.slice(0, 18).map((c) => (
                      <span
                        key={c}
                        className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-xs text-zinc-300"
                      >
                        {c}
                      </span>
                    ))}
                    {profile.columns.length > 18 && (
                      <span className="text-xs text-zinc-500">
                        +{profile.columns.length - 18} more
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Insights */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h2 className="text-lg font-medium">3) LLM Insights</h2>
            {!insights ? (
              <p className="mt-3 text-sm text-zinc-400">
                Click <span className="font-medium">Generate Insights</span> to get a plain-English summary.
              </p>
            ) : (
              <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-200">
                {insights}
              </pre>
            )}
          </div>
        </section>

        {/* Ask */}
        <section className="mt-6 rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
          <h2 className="text-lg font-medium">4) Ask Your Data</h2>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder='e.g. "What patterns do you see in the numeric columns?"'
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-50 placeholder:text-zinc-600"
            />
            <button
              onClick={handleAsk}
              disabled={loadingAsk || !question.trim()}
              className="rounded-lg bg-white px-4 py-2 text-sm font-medium text-zinc-900 disabled:opacity-40"
            >
              {loadingAsk ? "Asking..." : "Ask"}
            </button>
          </div>

          {answer && (
            <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-sm text-zinc-200">
              {answer}
            </pre>
          )}
        </section>

        <footer className="mt-10 text-xs text-zinc-500">
          MVP now. Next: model training UI + prediction form + SHAP explanations + file_id sessions.
        </footer>
      </div>
    </main>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-zinc-800 bg-zinc-950 px-3 py-1 text-xs text-zinc-300">
      {label}
    </span>
  );
}
