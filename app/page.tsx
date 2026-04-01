'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import URLInput from '@/components/URLInput';
import { analyzeUrl } from '@/services/api';
import { saveAnalysisResult } from '@/services/analysis-cache';
import { AnalyzeRequest, AnalyzeResponse } from '@/types';

function getProgressFromElapsed(elapsedMs: number): number {
  // Staged curve with deliberate plateaus: load -> stall -> load -> stall.
  if (elapsedMs < 2200) {
    return 6 + (elapsedMs / 2200) * 26; // 6 -> 32
  }
  if (elapsedMs < 3300) {
    return 32; // stall
  }
  if (elapsedMs < 6200) {
    return 32 + ((elapsedMs - 3300) / 2900) * 28; // 32 -> 60
  }
  if (elapsedMs < 7600) {
    return 60; // stall
  }
  if (elapsedMs < 10400) {
    return 60 + ((elapsedMs - 7600) / 2800) * 25; // 60 -> 85
  }
  if (elapsedMs < 11600) {
    return 85; // stall
  }

  // Slow tail while backend finalizes.
  const tail = 85 + ((elapsedMs - 11600) / 9000) * 12;
  return Math.min(tail, 97);
}

function getLoadingStage(progress: number): string {
  if (progress < 32) return 'Scanning website structure...';
  if (progress < 60) return 'Running performance and runtime checks...';
  if (progress < 85) return 'Evaluating semantic and UX signals...';
  if (progress < 99) return 'Finalizing recommendations...';
  return 'Preparing results page...';
}

export default function HomePage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const router = useRouter();

  const handleAnalyze = async (req: AnalyzeRequest) => {
    setError('');
    setProgress(6);
    setLoading(true);

    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = getProgressFromElapsed(Date.now() - startedAt);
        // Never move backward and never hit 100% until backend completes.
        return Math.max(prev, Math.min(next, 99));
      });
    }, 140);

    try {
      const result: AnalyzeResponse = await analyzeUrl(req);
      saveAnalysisResult(result);
      window.clearInterval(timer);
      setProgress(100);
      await new Promise((resolve) => window.setTimeout(resolve, 280));
      router.push('/results');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'An error occurred';
      setError(msg);
      window.clearInterval(timer);
      setProgress(0);
      setLoading(false);
    }
  };

  return (
    <main>
      {/* Navbar */}
      <nav className="navbar">
        <div className="container">
          <div className="navbar-inner">
            <a href="/" className="logo">
              <div className="logo-icon">⚡</div>
              <span>UX<span className="gradient-text">Friction</span></span>
            </a>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                Multi-Modal UX Analysis
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero">
        <div className="container">
          <div className="hero-badge" style={{ marginBottom: '28px' }}>
            <span>✨</span>
            <span>AI-Powered UX Friction Analysis</span>
          </div>
          <h1>
            Measure Website<br />
            <span className="gradient-text">UX Friction</span> Instantly
          </h1>
          <p>
            Multi-modal analysis combining structural graph modeling, runtime behavioral
            profiling, and semantic clarity scoring — powered by AI recommendations.
          </p>
        </div>
      </section>

      {/* Input Form */}
      <section style={{ paddingBottom: '60px' }}>
        <div className="container">
          <URLInput onAnalyze={handleAnalyze} loading={loading} />

          {error && (
            <div
              className="animate-fade-in"
              style={{
                maxWidth: '720px', margin: '20px auto 0',
                padding: '16px 20px',
                background: 'rgba(244, 63, 94, 0.1)',
                border: '1px solid rgba(244, 63, 94, 0.3)',
                borderRadius: 'var(--radius-md)',
                color: '#fb7185',
                fontSize: '14px',
              }}
            >
              ⚠️ {error}
            </div>
          )}
        </div>
      </section>

      {loading && (
        <div className="analysis-overlay animate-fade-in" role="status" aria-live="polite" aria-busy="true">
          <div className="analysis-overlay-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>
                {getLoadingStage(progress)}
              </span>
              <span className="mono" style={{ fontSize: '13px', color: 'var(--accent-teal)', fontWeight: 700 }}>
                {Math.round(progress)}%
              </span>
            </div>
            <div className="analysis-progress-track">
              <div className="analysis-progress-fill" style={{ width: `${Math.min(progress, 100)}%` }} />
            </div>
          </div>
        </div>
      )}


    </main>
  );
}
