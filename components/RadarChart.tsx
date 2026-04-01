'use client';

import React from 'react';

interface RadarDataPoint {
    label: string;
    value: number;   // 0-1
    color: string;
}

interface Props {
    data: RadarDataPoint[];
}

function polarToXY(angle: number, r: number, cx: number, cy: number) {
    const rad = (angle - 90) * (Math.PI / 180);
    return {
        x: cx + r * Math.cos(rad),
        y: cy + r * Math.sin(rad),
    };
}

export default function RadarChart({ data }: Props) {
    const size = 320;
    const cx = size / 2;
    const cy = size / 2;
    const maxR = 110;
    const n = data.length;
    const angles = data.map((_, i) => (360 / n) * i);

    // Ring levels
    const levels = [0.25, 0.5, 0.75, 1.0];

    // Grid polygon points
    const levelPoints = (fraction: number) =>
        angles.map((a) => polarToXY(a, maxR * fraction, cx, cy));

    const polyStr = (pts: { x: number; y: number }[]) =>
        pts.map((p) => `${p.x},${p.y}`).join(' ');

    // Data polygon
    const dataPoints = data.map((d, i) => polarToXY(angles[i], maxR * d.value, cx, cy));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
            <svg
                width={size}
                height={size}
                viewBox={`0 0 ${size} ${size}`}
                style={{ overflow: 'visible', maxWidth: '100%' }}
            >
                {/* Grid rings */}
                {levels.map((l, li) => (
                    <polygon
                        key={li}
                        points={polyStr(levelPoints(l))}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth={1}
                    />
                ))}

                {/* Axis lines */}
                {angles.map((a, i) => {
                    const outer = polarToXY(a, maxR, cx, cy);
                    return (
                        <line
                            key={i}
                            x1={cx} y1={cy}
                            x2={outer.x} y2={outer.y}
                            stroke="rgba(255,255,255,0.08)"
                            strokeWidth={1}
                        />
                    );
                })}

                {/* Data polygon fill */}
                <polygon
                    points={polyStr(dataPoints)}
                    fill="rgba(20,184,166,0.18)"
                    stroke="rgba(20,184,166,0.6)"
                    strokeWidth={2}
                    strokeLinejoin="round"
                />

                {/* Data points */}
                {dataPoints.map((p, i) => (
                    <circle
                        key={i}
                        cx={p.x} cy={p.y}
                        r={5}
                        fill={data[i].color}
                        stroke="#0a0a0f"
                        strokeWidth={2}
                    />
                ))}

                {/* Labels */}
                {angles.map((a, i) => {
                    const labelPt = polarToXY(a, maxR + 22, cx, cy);
                    const anchor =
                        Math.abs(labelPt.x - cx) < 5 ? 'middle'
                            : labelPt.x < cx ? 'end' : 'start';
                    return (
                        <g key={i}>
                            <text
                                x={labelPt.x}
                                y={labelPt.y - 4}
                                textAnchor={anchor}
                                fontSize={12}
                                fontWeight={600}
                                fill="var(--text-secondary)"
                                fontFamily="Inter, sans-serif"
                            >
                                {data[i].label}
                            </text>
                            <text
                                x={labelPt.x}
                                y={labelPt.y + 10}
                                textAnchor={anchor}
                                fontSize={11}
                                fill={data[i].color}
                                fontFamily="JetBrains Mono, monospace"
                                fontWeight={700}
                            >
                                {Math.round(data[i].value * 100)}
                            </text>
                        </g>
                    );
                })}
            </svg>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
                {data.map((d, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                        <div style={{ width: 10, height: 10, borderRadius: '50%', background: d.color }} />
                        <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{d.label}</span>
                    </div>
                ))}
            </div>
        </div>
    );
}
