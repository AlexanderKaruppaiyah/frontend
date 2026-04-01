'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnalyzeResponse } from '@/types';
import PageOverlay from '@/components/PageOverlay';
import { FrictionFilter } from '@/services/gnn-view';
import { getAnalysisResult } from '@/services/analysis-cache';

export default function VisualizePage() {
    const [data] = useState<AnalyzeResponse | null>(() => {
        return getAnalysisResult();
    });
    const [frictionFilter, setFrictionFilter] = useState<FrictionFilter>('all');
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

    const visualization = data.visualization;
    const gnn = visualization?.gnn || null;
    const pagesAnalyzed = Math.max(1, data.pages_analyzed || visualization?.overlay?.pages?.length || 1);

    if (!visualization) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <p style={{ color: 'var(--text-muted)' }}>No visualization data available.</p>
            </div>
        );
    }

    // Calculate zone counts
    const allRegions = visualization.overlay?.regions || [];
    const lowCount = allRegions.filter(r => r.friction === 'low').length;
    const mediumCount = allRegions.filter(r => r.friction === 'medium').length;
    const highCount = allRegions.filter(r => r.friction === 'high').length;
    const totalCount = allRegions.length;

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
                            <button className="btn-secondary" onClick={() => router.push('/results')}>
                                ← Back to Report
                            </button>
                        </div>
                    </div>
                </div>
            </nav>

            <div className="container" style={{ paddingTop: '32px' }}>
                {/* Header */}
                <div className="animate-fade-in" style={{ marginBottom: '28px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
                        <div>
                            <h1 style={{ fontSize: '26px', fontWeight: 800, marginBottom: '8px' }}>
                                Friction Visualization
                            </h1>
                            <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap' }}>
                                <span className="url-pill">🌐 {data.url}</span>
                                <span style={{ fontSize: '12px', color: 'var(--text-muted)', padding: '4px 10px', background: 'rgba(20, 184, 166, 0.1)', borderRadius: '6px', fontWeight: 600 }}>
                                    📄 {pagesAnalyzed} {pagesAnalyzed === 1 ? 'page' : 'pages'} analyzed
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Legend */}
                    <div className="viz-legend">
                        <div className="viz-filter-group">
                            <button
                                type="button"
                                className={`viz-filter-btn ${frictionFilter === 'all' ? 'viz-filter-btn-active' : ''}`}
                                onClick={() => setFrictionFilter('all')}
                            >
                                All Zones <span style={{ opacity: 0.7 }}>({totalCount})</span>
                            </button>
                            <button
                                type="button"
                                className={`viz-filter-btn ${frictionFilter === 'low' ? 'viz-filter-btn-active' : ''}`}
                                onClick={() => setFrictionFilter('low')}
                            >
                                Low <span style={{ opacity: 0.7 }}>({lowCount})</span>
                            </button>
                            <button
                                type="button"
                                className={`viz-filter-btn ${frictionFilter === 'medium' ? 'viz-filter-btn-active' : ''}`}
                                onClick={() => setFrictionFilter('medium')}
                            >
                                Medium <span style={{ opacity: 0.7 }}>({mediumCount})</span>
                            </button>
                            <button
                                type="button"
                                className={`viz-filter-btn ${frictionFilter === 'high' ? 'viz-filter-btn-active' : ''}`}
                                onClick={() => setFrictionFilter('high')}
                            >
                                High <span style={{ opacity: 0.7 }}>({highCount})</span>
                            </button>
                        </div>
                        <div className="viz-legend-item">
                            <span className="viz-legend-dot viz-dot-low"></span>
                            Low Friction
                        </div>
                        <div className="viz-legend-item">
                            <span className="viz-legend-dot viz-dot-medium"></span>
                            Medium Friction
                        </div>
                        <div className="viz-legend-item">
                            <span className="viz-legend-dot viz-dot-high"></span>
                            High Friction
                        </div>
                    </div>
                </div>

                {/* Visualization Content */}
                <PageOverlay
                    gnn={gnn}
                    frictionFilter={frictionFilter}
                    overlay={visualization.overlay}
                    sourceUrl={data.url}
                />
            </div>
        </main>
    );
}
