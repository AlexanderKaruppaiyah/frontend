'use client';

import React from 'react';
import { RecommendationsResult } from '@/types';

const areaColors: Record<string, { bg: string; border: string; color: string; icon: string }> = {
    Performance: { bg: 'rgba(6,182,212,0.08)', border: 'rgba(6,182,212,0.25)', color: '#67e8f9', icon: '⚡' },
    Structure: { bg: 'rgba(20,184,166,0.08)', border: 'rgba(20,184,166,0.25)', color: '#5eead4', icon: '🏗️' },
    Clarity: { bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.25)', color: '#34d399', icon: '📝' },
    General: { bg: 'rgba(255,255,255,0.04)', border: 'rgba(255,255,255,0.1)', color: '#94a3b8', icon: '💡' },
};

const severityStyle: Record<string, string> = {
    Low: 'badge-low',
    Medium: 'badge-medium',
    High: 'badge-high',
    Critical: 'badge-critical',
};

interface Props {
    data: RecommendationsResult;
}

export default function Recommendations({ data }: Props) {
    const { diagnosis, friction_severity, recommendations } = data;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Diagnosis */}
            <div className="card" style={{ padding: '28px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                    <span style={{ fontSize: '22px' }}>🧠</span>
                    <h3 style={{ fontSize: '18px', fontWeight: 700 }}>AI Diagnosis</h3>
                    
                </div>
                <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '15px' }}>
                    {diagnosis}
                </p>
            </div>

            {/* Recommendations */}
            <div className="card" style={{ padding: '28px' }}>
                <h3 className="section-title" style={{ marginBottom: '24px' }}>Developer Recommendations</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {recommendations.map((rec, i) => {
                        const style = areaColors[rec.area] || areaColors.General;
                        return (
                            <div
                                key={i}
                                className="rec-card animate-fade-in-up"
                                style={{
                                    background: style.bg,
                                    borderColor: style.border,
                                    animationDelay: `${i * 80}ms`,
                                    animationFillMode: 'both',
                                }}
                            >
                                <div className="rec-number">{rec.priority}</div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                                        <span style={{ fontSize: '14px' }}>{style.icon}</span>
                                        <span
                                            style={{
                                                fontSize: '11px', fontWeight: 700, textTransform: 'uppercase',
                                                letterSpacing: '0.07em', color: style.color,
                                            }}
                                        >
                                            {rec.area}
                                        </span>
                                    </div>
                                    <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '6px' }}>
                                        {rec.action}
                                    </p>
                                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                                        {rec.rationale}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
