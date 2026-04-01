'use client';

import React, { useMemo } from 'react';
import { GNNResult, VisualizationOverlay } from '@/types';
import { FrictionFilter } from '@/services/gnn-view';
import OverlayCarousel from '@/components/OverlayCarousel';

interface Props {
    gnn: GNNResult | null;
    frictionFilter?: FrictionFilter;
    overlay?: VisualizationOverlay;
    sourceUrl: string;
}

function frictionColor(score: number): string {
    if (score < 0.4) return '#10b981';
    if (score < 0.7) return '#f59e0b';
    return '#f43f5e';
}

export default function PageOverlay({ gnn, frictionFilter = 'all', overlay, sourceUrl }: Props) {
    const hasGeometry = !!overlay && !!overlay.page_width && !!overlay.page_height;

    const regions = useMemo(() => {
        const inputRegions = overlay?.regions || [];
        if (frictionFilter === 'all') {
            return inputRegions;
        }
        return inputRegions.filter(r => r.friction === frictionFilter);
    }, [overlay, frictionFilter]);

    if (!gnn || !hasGeometry) {
        return (
            <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                    Page geometry data is not available for this filter.
                </p>
            </div>
        );
    }

    // Calculate zone counts
    const allZones = overlay?.regions || [];
    const displayedCount = regions.length;
    const lowCount = frictionFilter === 'all' ? allZones.filter(z => z.friction === 'low').length : frictionFilter === 'low' ? displayedCount : 0;
    const mediumCount = frictionFilter === 'all' ? allZones.filter(z => z.friction === 'medium').length : frictionFilter === 'medium' ? displayedCount : 0;
    const highCount = frictionFilter === 'all' ? allZones.filter(z => z.friction === 'high').length : frictionFilter === 'high' ? displayedCount : 0;

    return (
        <div className="animate-fade-in-up">
            {/* Summary cards - shows what's being displayed */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '14px' }}>
                <div className="card" style={{ padding: '10px', textAlign: 'center', borderLeft: frictionFilter === 'low' ? '3px solid #10b981' : 'none', opacity: frictionFilter === 'all' || frictionFilter === 'low' ? 1 : 0.5 }}>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '3px' }}>Low Friction</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#10b981' }}>{lowCount}</div>
                </div>
                <div className="card" style={{ padding: '10px', textAlign: 'center', borderLeft: frictionFilter === 'medium' ? '3px solid #f59e0b' : 'none', opacity: frictionFilter === 'all' || frictionFilter === 'medium' ? 1 : 0.5 }}>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '3px' }}>Medium Friction</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#f59e0b' }}>{mediumCount}</div>
                </div>
                <div className="card" style={{ padding: '10px', textAlign: 'center', borderLeft: frictionFilter === 'high' ? '3px solid #f43f5e' : 'none', opacity: frictionFilter === 'all' || frictionFilter === 'high' ? 1 : 0.5 }}>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '3px' }}>High Friction</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#f43f5e' }}>{highCount}</div>
                </div>
                <div className="card" style={{ padding: '10px', textAlign: 'center', borderLeft: frictionFilter === 'all' ? '3px solid #14b8a6' : 'none' }}>
                    <div style={{ fontSize: '9px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginBottom: '3px' }}>Zones Displayed</div>
                    <div style={{ fontSize: '18px', fontWeight: 800, color: '#14b8a6' }}>{displayedCount}</div>
                </div>
            </div>

            {/* Explanation box */}
            <div className="card" style={{ padding: '12px 14px', marginBottom: '16px', background: 'rgba(20, 184, 166, 0.05)', borderLeft: '3px solid #14b8a6' }}>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0 }}>
                    <strong>💡 Component labels view</strong> shows each detected region with its component name only.
                    Colored box overlays are removed.
                </p>
            </div>

            <OverlayCarousel
                overlay={overlay!}
                regions={regions}
                title="Page Components"
                emptyMessage="No mapped friction regions found for this filter."
                getScore={(region) => region.frictionScore}
                getColor={frictionColor}
                mode="boxes"
            />

            {regions.length === 0 && (
                <p style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-muted)' }}>
                    No mapped friction regions found for this filter.
                </p>
            )}
        </div>
    );
}
