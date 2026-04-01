'use client';

import React from 'react';
import { TradeoffDetails } from '@/types';

interface Props {
    data: TradeoffDetails;
}

interface FrictionSource {
    label: string;
    description: string;
    impact: string;
    value: number;
    color: string;
    max: number;
}

function getFrictionLevel(pct: number): { label: string; color: string } {
    if (pct < 30) return { label: 'Low Friction', color: '#34d399' };
    if (pct < 60) return { label: 'Moderate Friction', color: '#fbbf24' };
    return { label: 'High Friction', color: '#f87171' };
}

function FrictionBar({ source }: { source: FrictionSource }) {
    const pct = Math.min((source.value / source.max) * 100, 100);
    const level = getFrictionLevel(pct);
    return (
        <div style={{ marginBottom: '12px', padding: '16px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                <div>
                    <span style={{ fontSize: '14px', color: 'var(--text-primary)', fontWeight: 600 }}>{source.label}</span>
                    <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{source.description}</p>
                </div>
                <span style={{
                    fontSize: '11px', fontWeight: 700, color: level.color,
                    background: `${level.color}22`, padding: '3px 10px',
                    borderRadius: '20px', whiteSpace: 'nowrap', marginLeft: '12px'
                }}>
                    {level.label}
                </span>
            </div>
            <div className="score-bar-track" style={{ marginBottom: '6px' }}>
                <div
                    className="score-bar-fill"
                    style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${source.color}66, ${source.color})` }}
                />
            </div>
            <p style={{ fontSize: '11px', color: source.color, marginTop: '4px' }}>&#8618; {source.impact}</p>
        </div>
    );
}

export default function TradeoffChart({ data }: Props) {
    const sources: FrictionSource[] = [
        {
            label: 'Layout Complexity',
            description: 'How much the page structure makes navigation harder for users',
            impact: 'Cluttered or deep layouts force users to search longer to find what they need.',
            value: data.weighted_struct,
            color: '#5eead4',
            max: 0.5,
        },
        {
            label: 'Performance Load',
            description: 'How much slow loading and heavy scripts frustrate users',
            impact: 'Slow pages cause task abandonment — every extra second of waiting reduces satisfaction.',
            value: data.weighted_runtime,
            color: '#67e8f9',
            max: 0.5,
        },
        {
            label: 'Content Clarity',
            description: 'How hard it is for users to understand what the page is saying',
            impact: 'Dense or confusing content forces users to re-read and increases mental effort.',
            value: data.weighted_clarity_inv,
            color: '#f97316',
            max: 0.5,
        },
    ];

    const effPct = Math.round(data.efficiency * 100);
    const dominant = sources.reduce((a, b) => (a.value > b.value ? a : b));
    const imbHigh = data.imbalance > 0.005;

    const effColor = effPct >= 60 ? '#34d399' : effPct >= 40 ? '#fbbf24' : '#f87171';
    const effRating = effPct >= 60 ? 'Good' : effPct >= 40 ? 'Fair' : 'Poor';
    const effMsg =
        effPct >= 60
            ? 'Users can navigate and understand this site without too much effort.'
            : effPct >= 40
                ? 'Users encounter noticeable friction — some tasks feel harder than they should be.'
                : 'Users are likely to struggle — the site demands too much effort for too little payoff.';

    const dominantIcon = dominant.label === 'Layout Complexity' ? '🏗️' : dominant.label === 'Performance Load' ? '⚡' : '📝';

    const balanceMsg = imbHigh
        ? 'The friction sources are unevenly distributed — one area stands out more than the others.'
        : 'Friction is spread fairly evenly across all areas — no single problem dominates.';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Overall Experience */}


            {/* Friction Sources */}
            <div>
                <h4 style={{
                    fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)',
                    marginBottom: '14px', textTransform: 'uppercase', letterSpacing: '0.06em'
                }}>
                    What&apos;s Causing UX Friction?
                </h4>
                {sources.map((s, i) => <FrictionBar key={i} source={s} />)}
            </div>

            {/* Key Takeaway */}
            <div className="glass" style={{ padding: '16px 20px', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
                <span style={{ fontSize: '22px' }}>{dominantIcon}</span>
                <div>
                    <p style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '4px' }}>
                        Biggest friction source: {dominant.label}
                    </p>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        {balanceMsg}
                    </p>
                </div>
            </div>
        </div>
    );
}