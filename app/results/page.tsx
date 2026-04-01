'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ScoreCard from '@/components/ScoreCard';
import Recommendations from '@/components/Recommendations';
import RadarChart from '@/components/RadarChart';
import TradeoffChart from '@/components/TradeoffChart';
import { AnalyzeResponse } from '@/types';
import { getAnalysisResult } from '@/services/analysis-cache';
import { exportAnalysisReportAsPDF } from '@/services/export-pdf';

function MetricRow({ label, value, unit = '' }: { label: string; value: string | number; unit?: string }) {
    return (
        <div className="metric-row">
            <span className="metric-label">{label}</span>
            <span className="metric-value" style={{ color: 'var(--text-primary)' }}>
                {value}{unit && <span style={{ color: 'var(--text-muted)', marginLeft: '3px', fontSize: '12px' }}>{unit}</span>}
            </span>
        </div>
    );
}

export default function ResultsPage() {
    const [data] = useState<AnalyzeResponse | null>(() => {
        return getAnalysisResult();
    });
    const router = useRouter();

    useEffect(() => {
        if (!data) router.replace('/');
    }, [data, router]);

    if (!data) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="spinner" />
            </div>
        );
    }

    const { scores, structural, runtime, semantic, tradeoff, recommendations, url, analysis_time_seconds, user_requirements } = data;
    const derived = data.derived_metrics;
    const pagesAnalyzed = Math.max(1, data.pages_analyzed || data.visualization?.overlay?.pages?.length || 1);

    const radarData = [
        { label: 'Structure', value: scores.S_struct, color: '#5eead4' },
        { label: 'Runtime', value: scores.S_runtime, color: '#67e8f9' },
        { label: 'Semantic', value: scores.S_semantic, color: '#34d399' },
    ];

    // penalizedDisplay: 0 = no friction (great), 1 = max friction (terrible)
    const penalizedDisplay = (scores.UX_penalized + 1) / 2; // map [-1,1] → [0,1]

    // usabilityScore: 0 = unusable, 1 = perfectly usable (inverse of friction)
    const usabilityScore = 1 - penalizedDisplay;

    // Friction severity: high penalizedDisplay = more friction = worse
    const penalizedSeverity: 'low' | 'medium' | 'high' | 'critical' =
        penalizedDisplay >= 0.75 ? 'critical' :
            penalizedDisplay >= 0.5 ? 'high' :
                penalizedDisplay >= 0.25 ? 'medium' :
                    'low';
    const penalizedSeverityLabel = penalizedSeverity.charAt(0).toUpperCase() + penalizedSeverity.slice(1);

    return (
        <main style={{ paddingBottom: '80px' }}>
            {/* Navbar */}
            <nav className="navbar">
                <div className="container">
                    <div className="navbar-inner">
                        <Link href="/" className="logo">
                            <div className="logo-icon">⚡</div>
                            <span>UX<span className="gradient-text">Friction</span></span>
                        </Link>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <button
                                className="btn-secondary"
                                onClick={async () => {
                                    await exportAnalysisReportAsPDF(data);
                                }}
                                title="Export analysis report as PDF"
                            >
                                📥 Export PDF
                            </button>
                            <button className="btn-secondary" onClick={() => router.push('/')} id="back-btn">
                                ← New Analysis
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <div id="results-report-root" className="container" style={{ paddingTop: '40px' }}>

                {/* Header */}
                <div className="animate-fade-in" style={{ marginBottom: '36px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px', flexWrap: 'wrap' }}>
                        <h1 style={{ fontSize: '28px', fontWeight: 800 }}>UX Friction Report</h1>
                        <span className={`badge badge-${penalizedSeverity}`}>
                            {penalizedSeverityLabel} Friction
                        </span>
                        <button
                            className="btn-visualize no-pdf"
                            onClick={() => router.push('/visualize')}
                        >
                            🔍 Visualize
                        </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                        <span className="url-pill">🌐 {url}</span>
                        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                            ⏱ Analyzed in {analysis_time_seconds}s
                        </span>
                        <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                            📄 Site-wide aggregate from {pagesAnalyzed} {pagesAnalyzed === 1 ? 'page' : 'pages'}
                        </span>
                    </div>
                    {data.scrape_error && (
                        <div style={{ marginTop: '12px', padding: '10px 16px', background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: 'var(--radius-sm)', fontSize: '13px', color: '#fbbf24' }}>
                            ⚠️ Partial load: {data.scrape_error}. Results may be incomplete.
                        </div>
                    )}
                </div>

                {/* Core Scores */}
                <h2 className="section-title" style={{ marginBottom: '20px' }}>Core Scores</h2>
                <div className="grid-4" style={{ marginBottom: '40px' }}>
                    <ScoreCard
                        label="Structural"
                        value={scores.S_struct}
                        icon="🏗️"
                        description="DOM complexity"
                        badDirection="high"
                        delay={0}
                    />
                    <ScoreCard
                        label="Runtime"
                        value={scores.S_runtime}
                        icon="⚡"
                        description="Performance cost"
                        badDirection="high"
                        delay={80}
                    />
                    <ScoreCard
                        label="Semantic"
                        value={scores.S_semantic}
                        icon="📝"
                        description="Content clarity"
                        badDirection="low"
                        delay={160}
                    />
                    <ScoreCard
                        label="UX Usability"
                        value={usabilityScore}
                        icon="🎯"
                        description="Overall usability score"
                        badDirection="low"
                        scoreType="usability"
                        delay={240}
                    />
                </div>

                {/* Derived UX Metrics */}
                {derived && (
                    <>
                        <h2 className="section-title" style={{ marginBottom: '20px' }}>Derived UX Metrics</h2>
                        <div className="grid-3" style={{ marginBottom: '40px' }}>
                            <ScoreCard
                                label="Navigational Efficiency"
                                value={derived.navigational_efficiency}
                                icon="🧭"
                                description="Ease of moving through UI"
                                badDirection="low"
                                delay={0}
                            />
                            <ScoreCard
                                label="Operational Efficiency"
                                value={derived.operational_efficiency}
                                icon="⚙️"
                                description="Runtime task responsiveness"
                                badDirection="low"
                                delay={70}
                            />
                            <ScoreCard
                                label="Accessibility Readiness"
                                value={derived.accessibility_readiness}
                                icon="♿"
                                description="A11y-friendliness readiness"
                                badDirection="low"
                                delay={140}
                            />
                            <ScoreCard
                                label="Clarity Score"
                                value={derived.clarity_score}
                                icon="🔎"
                                description="Content readability and coherence"
                                badDirection="low"
                                delay={210}
                            />
                            <ScoreCard
                                label="Cognitive Load Index"
                                value={derived.cognitive_load_index}
                                icon="🧠"
                                description="Mental effort required"
                                badDirection="high"
                                delay={280}
                            />
                            <ScoreCard
                                label="Flow Complexity Score"
                                value={derived.flow_complexity_score}
                                icon="🌊"
                                description="Complexity of interaction flow"
                                badDirection="high"
                                delay={350}
                            />
                        </div>
                    </>
                )}


                {/* Radar + Structural details */}
                <div className="grid-2" style={{ marginBottom: '40px' }}>
                    <div className="card" style={{ padding: '28px' }}>
                        <h2 className="section-title" style={{ marginBottom: '24px' }}>Score Radar</h2>
                        <RadarChart data={radarData} />
                    </div>

                    <div className="card" style={{ padding: '28px' }}>
                        <h2 className="section-title" style={{ marginBottom: '20px' }}>Structural Breakdown</h2>
                        <MetricRow label="DOM Nodes" value={structural.node_count} />
                        <MetricRow label="Max Depth" value={structural.max_depth} />
                        <MetricRow label="Avg Depth" value={structural.avg_depth} />
                        <MetricRow label="Branching Factor" value={structural.branching_factor} />
                        <MetricRow label="Interaction Density" value={(structural.interaction_density * 100).toFixed(1)} unit="%" />
                        <MetricRow label="Heading Inconsistency" value={(structural.heading_inconsistency * 100).toFixed(1)} unit="%" />
                        <MetricRow label="Visual Density" value={(structural.visual_density * 100).toFixed(1)} unit="%" />
                    </div>
                </div>

                {/* Runtime + Semantic details */}
                <div className="grid-2" style={{ marginBottom: '40px' }}>
                    <div className="card" style={{ padding: '28px' }}>
                        <h2 className="section-title" style={{ marginBottom: '20px' }}>Runtime Metrics</h2>
                        <MetricRow label="Page Load Time" value={runtime.load_time_ms} unit="ms" />
                        <MetricRow label="First Contentful Paint" value={runtime.fmp_ms} unit="ms" />
                        <MetricRow label="Time to Interactive" value={runtime.tti_ms} unit="ms" />
                        <MetricRow label="Long Tasks (>50ms)" value={runtime.long_task_count} />
                        <MetricRow label="Layout Shifts" value={runtime.layout_shift_count} />
                        <MetricRow label="Total Resources" value={runtime.resource_count} />
                        <MetricRow label="JS Blocking" value={runtime.js_blocking_ms} unit="ms" />
                    </div>

                    <div className="card" style={{ padding: '28px' }}>
                        <h2 className="section-title" style={{ marginBottom: '20px' }}>Semantic Metrics</h2>
                        <MetricRow label="Readability Score" value={(semantic.readability * 100).toFixed(1)} unit="/100" />
                        <MetricRow label="Redundancy Index" value={(semantic.redundancy_index * 100).toFixed(1)} unit="%" />
                        <MetricRow label="Coherence Proxy" value={(semantic.coherence_proxy * 100).toFixed(1)} unit="/100" />
                        <MetricRow label="Content Segments" value={semantic.segment_count} />
                        <MetricRow label="Total Word Count" value={semantic.total_word_count} />
                        <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border)' }}>
                            <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>User Requirements</p>
                            <MetricRow label="Performance Priority" value={user_requirements.u_perf.toFixed(1)} />
                            <MetricRow label="Clarity Priority" value={user_requirements.u_clarity.toFixed(1)} />
                            <MetricRow label="Structure Priority" value={user_requirements.u_structure.toFixed(1)} />
                        </div>
                    </div>
                </div>

                {/* Trade-off */}
                <div style={{ marginBottom: '40px' }}>
                    <div className="card" style={{ padding: '28px' }}>
                        <h2 className="section-title" style={{ marginBottom: '24px' }}>Trade-off Analysis</h2>
                        <TradeoffChart data={tradeoff} />
                    </div>
                </div>

                {/* Recommendations */}
                <h2 className="section-title" style={{ marginBottom: '20px' }}>AI Recommendations</h2>
                {recommendations && <Recommendations data={recommendations} />}

            </div>
        </main>
    );
}
