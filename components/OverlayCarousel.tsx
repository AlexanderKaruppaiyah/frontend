'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { OverlayPageImage, OverlayRegion, VisualizationOverlay } from '@/types';

interface Props {
    overlay: VisualizationOverlay;
    regions: OverlayRegion[];
    title: string;
    emptyMessage: string;
    getScore: (region: OverlayRegion) => number;
    getColor: (score: number) => string;
    mode?: 'boxes' | 'density';
}

function clamp01(value: number): number {
    return Math.max(0, Math.min(1, value));
}

function componentName(region: OverlayRegion): string {
    const tag = (region.tag || 'element').toLowerCase();
    const text = (region.text || '').trim();
    if (text) {
        return `${tag}: ${text.substring(0, 24)}`;
    }
    return tag;
}

export default function OverlayCarousel({
    overlay,
    regions,
    title,
    emptyMessage,
    getScore,
    getColor,
    mode = 'boxes',
}: Props) {
    const [slideIndex, setSlideIndex] = useState(0);
    const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

    const pageWidth = overlay.page_width;
    const pageHeight = overlay.page_height;
    const pages = (overlay.pages || []).filter(p => !!p.image_base64 && p.width > 0 && p.height > 0);
    const usePagedImages = pages.length > 0;

    const segmentHeight = Math.max(520, Math.round(pageWidth * 0.68));
    const slideCount = usePagedImages ? pages.length : Math.max(1, Math.ceil(pageHeight / segmentHeight));
    const activeSlide = Math.min(slideIndex, slideCount - 1);

    const slideInfo = useMemo(() => {
        const activePage: OverlayPageImage | null = usePagedImages ? pages[activeSlide] : null;
        const startY = activePage ? activePage.offset_y : activeSlide * segmentHeight;
        const viewHeight = activePage ? activePage.height : Math.max(1, Math.min(pageHeight, startY + segmentHeight) - startY);
        const endY = startY + viewHeight;

        // Use page-specific overlays if available, otherwise fall back to generic regions
        let regionsToDisplay = regions;
        if (usePagedImages && activePage && overlay.overlays_by_page) {
            const pageUrl = activePage.page_url;
            const pageKey = pageUrl.endsWith('/') ? pageUrl.slice(0, -1) : pageUrl;
            const normalizedKey = pageKey.toLowerCase();
            const pageSpecificOverlays = Object.entries(overlay.overlays_by_page).find(
                ([key]) => key.toLowerCase() === normalizedKey ||
                    key.toLowerCase() === normalizedKey + '/'
            )?.[1];
            if (pageSpecificOverlays && pageSpecificOverlays.length > 0) {
                const allowedNodeIds = new Set(regions.map(region => region.nodeId));
                regionsToDisplay = pageSpecificOverlays.filter(region => allowedNodeIds.has(region.nodeId));
            }
        }

        // When using paged images, show ALL regions on each page (not filtered by Y)
        // with page-specific overlays now
        const visibleRegions = usePagedImages
            ? regionsToDisplay
                .map(region => {
                    const leftPct = (region.x / pageWidth) * 100;
                    const widthPct = (region.width / pageWidth) * 100;
                    const topPct = (region.y / viewHeight) * 100;
                    const heightPct = (region.height / viewHeight) * 100;

                    return {
                        ...region,
                        leftPct,
                        widthPct,
                        topPct: Math.min(100, topPct),
                        heightPct,
                    };
                })
                .filter(r => r.widthPct > 0.1 && r.heightPct > 0.1)
            : regionsToDisplay
                .map(region => {
                    const regionTop = region.y;
                    const regionBottom = region.y + region.height;
                    if (regionBottom <= startY || regionTop >= endY) return null;

                    const clippedTop = Math.max(regionTop, startY);
                    const clippedBottom = Math.min(regionBottom, endY);
                    const clippedHeight = clippedBottom - clippedTop;
                    if (clippedHeight <= 1) return null;

                    const leftPct = (region.x / pageWidth) * 100;
                    const widthPct = (region.width / pageWidth) * 100;
                    const topPct = ((clippedTop - startY) / viewHeight) * 100;
                    const heightPct = (clippedHeight / viewHeight) * 100;

                    return {
                        ...region,
                        leftPct,
                        widthPct,
                        topPct,
                        heightPct,
                    };
                })
                .filter(Boolean) as Array<OverlayRegion & { leftPct: number; widthPct: number; topPct: number; heightPct: number }>;

        return { startY, viewHeight, visibleRegions, activePage };
    }, [activeSlide, segmentHeight, pageHeight, regions, pageWidth, usePagedImages, pages, overlay]);

    const hoveredRegion = hoveredNodeId
        ? regions.find(r => r.nodeId === hoveredNodeId) || null
        : null;
    const heatmapCanvasRef = useRef<HTMLCanvasElement | null>(null);


    useEffect(() => {
        if (mode !== 'density') return;
        const canvas = heatmapCanvasRef.current;
        if (!canvas) return;

        const parent = canvas.parentElement;
        if (!parent) return;

        const rect = parent.getBoundingClientRect();
        const width = Math.max(1, Math.floor(rect.width));
        const height = Math.max(1, Math.floor(rect.height));
        const dpr = window.devicePixelRatio || 1;

        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, width, height);

        const drawRegion = (region: OverlayRegion & { leftPct: number; widthPct: number; topPct: number; heightPct: number }) => {
            const score = clamp01(getScore(region));
            if (score <= 0.04) return;

            const centerX = ((region.leftPct + region.widthPct / 2) / 100) * width;
            const centerY = ((region.topPct + region.heightPct / 2) / 100) * height;
            const radiusX = Math.max(16, (region.widthPct / 100) * width * 0.7);
            const radiusY = Math.max(14, (region.heightPct / 100) * height * 0.75);
            const radius = Math.max(radiusX, radiusY);
            const baseColor = getColor(score);

            const grad = ctx.createRadialGradient(centerX, centerY, radius * 0.1, centerX, centerY, radius);
            grad.addColorStop(0, `${baseColor}${Math.round(170 * score).toString(16).padStart(2, '0')}`);
            grad.addColorStop(0.45, `${baseColor}${Math.round(110 * score).toString(16).padStart(2, '0')}`);
            grad.addColorStop(1, `${baseColor}00`);

            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(centerX, centerY, radiusX, radiusY, 0, 0, Math.PI * 2);
            ctx.fill();
        };

        slideInfo.visibleRegions.forEach(drawRegion);
    }, [mode, slideInfo, getScore, getColor]);

    function nextSlide() {
        setSlideIndex(prev => (prev + 1) % slideCount);
    }

    function prevSlide() {
        setSlideIndex(prev => (prev - 1 + slideCount) % slideCount);
    }

    return (
        <div className="card" style={{ padding: '18px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                    <h3 className="section-title" style={{ marginBottom: '6px', fontSize: '17px' }}>{title}</h3>
                    {slideInfo.activePage?.page_url && (
                        <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0, wordBreak: 'break-all', marginBottom: '4px' }}>
                            📄 {slideInfo.activePage.page_url}
                        </p>
                    )}
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', margin: 0 }}>
                        {slideInfo.visibleRegions.length} {mode === 'density' ? 'cognitive load zones' : 'friction zones'} detected on this page
                    </p>
                </div>
                <div className="viz-carousel-controls">
                    <button type="button" className="viz-carousel-btn" onClick={prevSlide} disabled={slideCount <= 1}>
                        ←
                    </button>
                    <span className="viz-carousel-index">{activeSlide + 1}/{slideCount}</span>
                    <button type="button" className="viz-carousel-btn" onClick={nextSlide} disabled={slideCount <= 1}>
                        →
                    </button>
                </div>
            </div>

            <div className="viz-overlay-wrap" style={{ aspectRatio: `${pageWidth} / ${slideInfo.viewHeight}` }}>
                {slideInfo.activePage ? (
                    <img
                        src={`data:image/jpeg;base64,${slideInfo.activePage.image_base64}`}
                        alt={`Captured webpage page ${slideInfo.activePage.index}`}
                        className="viz-overlay-image"
                    />
                ) : (
                    <img
                        src={`data:image/jpeg;base64,${overlay.image_base64}`}
                        alt="Captured webpage"
                        className="viz-overlay-image-cropped"
                        style={{ transform: `translateY(-${(slideInfo.startY / pageHeight) * 100}%)` }}
                    />
                )}
                <div className="viz-overlay-layer">
                    {mode === 'density' ? (
                        <canvas ref={heatmapCanvasRef} className="viz-heatmap-canvas" />
                    ) : (
                        slideInfo.visibleRegions.map(region => {
                            const score = clamp01(getScore(region));
                            const color = getColor(score);
                            const isHovered = hoveredNodeId === region.nodeId;
                            return (
                                <button
                                    key={`${activeSlide}-${region.nodeId}`}
                                    type="button"
                                    className="viz-overlay-region viz-overlay-region-label"
                                    style={{
                                        left: `${Math.max(0, region.leftPct)}%`,
                                        top: `${Math.max(0, region.topPct)}%`,
                                        width: 'auto',
                                        height: 'auto',
                                        background: 'transparent',
                                        border: 'none',
                                        boxShadow: 'none',
                                    }}
                                    onMouseEnter={() => setHoveredNodeId(region.nodeId)}
                                    onMouseLeave={() => setHoveredNodeId(null)}
                                    title={`${componentName(region)} · ${(score * 100).toFixed(1)}%`}
                                >
                                    <span
                                        className="viz-overlay-chip"
                                        style={{
                                            color,
                                            borderColor: color,
                                            background: isHovered ? `${color}3B` : `${color}24`,
                                            boxShadow: isHovered ? `0 0 10px ${color}66` : 'none',
                                        }}
                                    >
                                        {componentName(region)}
                                    </span>
                                </button>
                            );
                        })
                    )}
                </div>
            </div>

            {regions.length === 0 && (
                <p style={{ marginTop: '10px', fontSize: '12px', color: 'var(--text-muted)' }}>
                    {emptyMessage}
                </p>
            )}

            {hoveredRegion && (
                <div className="viz-overlay-info">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: '250px' }}>
                        <span className="mono" style={{ fontSize: '11px', background: 'rgba(20, 184, 166, 0.2)', padding: '2px 6px', borderRadius: '4px' }}>
                            &lt;{hoveredRegion.tag}&gt;
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {hoveredRegion.text ? hoveredRegion.text.substring(0, 40) : 'Interactive element'}
                        </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            Depth: <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{hoveredRegion.depth}</span>
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                            Score: <span style={{ fontWeight: 700, color: getColor(clamp01(getScore(hoveredRegion))) }}>{(clamp01(getScore(hoveredRegion)) * 100).toFixed(0)}%</span>
                        </span>
                        <span style={{
                            fontSize: '10px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '3px',
                            background: hoveredRegion.friction === 'low' ? 'rgba(16, 185, 129, 0.1)' : hoveredRegion.friction === 'medium' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(244, 63, 94, 0.1)',
                            color: hoveredRegion.friction === 'low' ? '#10b981' : hoveredRegion.friction === 'medium' ? '#f59e0b' : '#f43f5e',
                            textTransform: 'uppercase'
                        }}>
                            {hoveredRegion.friction}
                        </span>
                    </div>
                </div>
            )}

        </div>
    );
}
