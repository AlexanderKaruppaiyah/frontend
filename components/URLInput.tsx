'use client';

import React, { useState } from 'react';
import { AnalyzeRequest } from '@/types';

interface Props {
    onAnalyze: (req: AnalyzeRequest) => void;
    loading: boolean;
}

const SliderField = ({
    label,
    value,
    onChange,
    color,
    description,
}: {
    label: string;
    value: number;
    onChange: (v: number) => void;
    color: string;
    description: string;
}) => (
    <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <div>
                <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>{label}</span>
                <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginLeft: '8px' }}>{description}</span>
            </div>
            <span
                className="mono"
                style={{
                    fontSize: '15px', fontWeight: 700,
                    color, minWidth: '36px', textAlign: 'right',
                }}
            >
                {value.toFixed(1)}
            </span>
        </div>
        <input
            className="slider"
            type="range"
            min={0} max={1} step={0.1}
            value={value}
            onChange={(e) => onChange(parseFloat(e.target.value))}
            style={{ accentColor: color }}
            id={`slider-${label.toLowerCase().replace(/\s+/g, '-')}`}
        />
        <div style={{
            display: 'flex', justifyContent: 'space-between',
            fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px',
        }}>
            <span>Low priority</span><span>High priority</span>
        </div>
    </div>
);

export default function URLInput({ onAnalyze, loading }: Props) {
    const [url, setUrl] = useState('');
    const [userRequirementText, setUserRequirementText] = useState('');
    const [uPerf, setUPerf] = useState(0.5);
    const [uClarity, setUClarity] = useState(0.5);
    const [uStructure, setUStructure] = useState(0.5);
    const [urlError, setUrlError] = useState('');
    const [showRequirements, setShowRequirements] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = url.trim();
        if (!trimmed) { setUrlError('Please enter a URL'); return; }
        setUrlError('');
        onAnalyze({
            url: trimmed,
            user_requirements: { u_perf: uPerf, u_clarity: uClarity, u_structure: uStructure },
            user_requirements_text: userRequirementText.trim(),
            crawl_all_pages: true,
        });
    };

    return (
        <div className="card animate-fade-in-up" style={{ padding: '40px', maxWidth: '720px', margin: '0 auto' }}>
            <form onSubmit={handleSubmit}>
                {/* URL input */}
                <div style={{ marginBottom: '8px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '10px', color: 'var(--text-secondary)' }}>
                        Website URL
                    </label>
                    <div style={{ position: 'relative' }}>
                        <span style={{
                            position: 'absolute', left: '16px', top: '50%', transform: 'translateY(-50%)',
                            fontSize: '18px', pointerEvents: 'none',
                        }}>🌐</span>
                        <input
                            id="url-input"
                            className="input"
                            type="text"
                            value={url}
                            onChange={(e) => { setUrl(e.target.value); setUrlError(''); }}
                            placeholder="https://example.com"
                            style={{ paddingLeft: '46px' }}
                            disabled={loading}
                        />
                    </div>
                    {urlError && (
                        <p style={{ color: 'var(--accent-rose)', fontSize: '13px', marginTop: '6px' }}>{urlError}</p>
                    )}
                </div>

                <div style={{ marginTop: '16px', marginBottom: '8px' }}>
                    <label style={{ display: 'block', fontSize: '14px', fontWeight: 600, marginBottom: '10px', color: 'var(--text-secondary)' }}>
                        UX Requirement (Text)
                    </label>
                    <textarea
                        className="input"
                        value={userRequirementText}
                        onChange={(e) => setUserRequirementText(e.target.value)}
                        placeholder="Example: Keep checkout flow simple, prioritize fast loading, and avoid confusing content."
                        disabled={loading}
                        rows={4}
                        style={{ resize: 'vertical', minHeight: '96px', padding: '14px 16px' }}
                    />
                </div>

                {/* Toggle requirements */}
                <button
                    type="button"
                    className="btn-secondary"
                    style={{ marginBottom: '24px', marginTop: '16px', width: '100%' }}
                    onClick={() => setShowRequirements(!showRequirements)}
                >
                    ⚙️ User Priority Settings
                    <span style={{ marginLeft: 'auto', opacity: 0.7 }}>{showRequirements ? '▲' : '▼'}</span>
                </button>

                {showRequirements && (
                    <div
                        className="glass animate-fade-in"
                        style={{ padding: '24px', marginBottom: '24px', borderRadius: 'var(--radius-md)' }}
                    >
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.6 }}>
                            Adjust your priorities to tune the UX friction scoring. Higher = more emphasis on that dimension.
                        </p>
                        <SliderField
                            label="Performance"
                            description="Page speed & responsiveness"
                            value={uPerf}
                            onChange={setUPerf}
                            color="var(--accent-teal)"
                        />
                        <SliderField
                            label="Clarity"
                            description="Content readability & coherence"
                            value={uClarity}
                            onChange={setUClarity}
                            color="var(--accent-emerald)"
                        />
                        <SliderField
                            label="Structure"
                            description="DOM complexity & navigation"
                            value={uStructure}
                            onChange={setUStructure}
                            color="var(--accent-teal-light)"
                        />
                    </div>
                )}

                <button
                    id="analyze-btn"
                    className="btn-primary"
                    type="submit"
                    disabled={loading}
                    style={{ width: '100%', padding: '16px', fontSize: '17px' }}
                >
                    {loading ? (
                        <>
                            <span className="spinner" style={{ width: 20, height: 20, borderWidth: 2 }} />
                            Analyzing...
                        </>
                    ) : (
                        <>⚡ Analyze UX Friction</>
                    )}
                </button>
            </form>
        </div>
    );
}
