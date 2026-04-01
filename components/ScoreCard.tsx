'use client';

import React from 'react';

interface Props {
    label: string;
    value: number;       // 0-1
    icon: string;
    description: string;
    /**
     * Direction of "bad":
     *  "high" = high score is bad (S_struct, S_runtime)
     *  "low"  = low score is bad (S_semantic, usability)
     */
    badDirection: 'high' | 'low';
    /** 'friction' uses friction labels; 'usability' uses usability labels (default: friction) */
    scoreType?: 'friction' | 'usability';
    delay?: number;
}

function getColor(value: number, bad: 'high' | 'low', scoreType: 'friction' | 'usability') {
    const score = bad === 'high' ? value : 1 - value;
    if (scoreType === 'usability') {
        if (score <= 0.30) return { fill: '#34d399', badge: 'low', label: 'Low' };
        if (score <= 0.50) return { fill: '#fbbf24', badge: 'medium', label: 'Medium' };
        if (score <= 0.65) return { fill: '#fb923c', badge: 'high', label: 'High' };
        return { fill: '#fb7185', badge: 'critical', label: 'Critical' };
    }
    if (score < 0.33) return { fill: '#34d399', badge: 'low', label: 'Low Friction' };
    if (score < 0.60) return { fill: '#fbbf24', badge: 'medium', label: 'Moderate' };
    if (score < 0.75) return { fill: '#fb923c', badge: 'high', label: 'High Friction' };
    return { fill: '#fb7185', badge: 'critical', label: 'Critical' };
}

export default function ScoreCard({ label, value, icon, description, badDirection, scoreType = 'friction', delay = 0 }: Props) {
    const { fill, badge, label: badgeLabel } = getColor(value, badDirection, scoreType);
    const pct = Math.round(value * 100);

    return (
        <div
            className="card animate-fade-in-up"
            style={{
                padding: '24px',
                animationDelay: `${delay}ms`,
                animationFillMode: 'both',
            }}
        >
            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '26px' }}>{icon}</span>
                    <div>
                        <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                            {label}
                        </p>
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{description}</p>
                    </div>
                </div>
                <span className={`badge badge-${badge}`}>{badgeLabel}</span>
            </div>

            {/* Big score */}
            <div style={{ marginBottom: '14px' }}>
                <span className="mono" style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1, color: fill }}>
                    {pct}
                </span>
                <span style={{ fontSize: '18px', color: 'var(--text-muted)', marginLeft: '4px' }}>/100</span>
            </div>

            {/* Bar */}
            <div className="score-bar-track">
                <div
                    className="score-bar-fill"
                    style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${fill}88, ${fill})` }}
                />
            </div>
        </div>
    );
}
