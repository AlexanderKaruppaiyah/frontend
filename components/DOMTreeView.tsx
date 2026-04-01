'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
    ReactFlow,
    Node,
    Edge,
    Background,
    Controls,
    MiniMap,
    Handle,
    Position,
    NodeProps,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { GNNResult, GNNNode } from '@/types';
import { buildViewGraph, FrictionFilter } from '@/services/gnn-view';

interface Props {
    gnn: GNNResult | null;
    frictionFilter?: FrictionFilter;
}

function frictionToColor(score: number): string {
    if (score >= 0.7) return '#ef4444';
    if (score >= 0.5) return '#f97316';
    if (score >= 0.3) return '#eab308';
    if (score >= 0.15) return '#84cc16';
    return '#22c55e';
}

function frictionToBg(score: number): string {
    if (score >= 0.7) return 'rgba(239, 68, 68, 0.15)';
    if (score >= 0.5) return 'rgba(249, 115, 22, 0.15)';
    if (score >= 0.3) return 'rgba(234, 179, 8, 0.12)';
    if (score >= 0.15) return 'rgba(132, 204, 22, 0.10)';
    return 'rgba(34, 197, 94, 0.08)';
}

function frictionToBorder(score: number): string {
    if (score >= 0.7) return 'rgba(239, 68, 68, 0.6)';
    if (score >= 0.5) return 'rgba(249, 115, 22, 0.5)';
    if (score >= 0.3) return 'rgba(234, 179, 8, 0.4)';
    if (score >= 0.15) return 'rgba(132, 204, 22, 0.35)';
    return 'rgba(34, 197, 94, 0.3)';
}

function DOMNodeComponent({ data }: NodeProps) {
    const [hovered, setHovered] = useState(false);
    const d = data as {
        tag: string;
        elementId: string;
        className: string;
        text: string;
        frictionScore: number;
        friction: string;
        childCount: number;
    };

    const color = frictionToColor(d.frictionScore);
    const bg = frictionToBg(d.frictionScore);
    const border = frictionToBorder(d.frictionScore);
    const pct = (d.frictionScore * 100).toFixed(0);

    let label = `<${d.tag}>`;
    if (d.elementId) label = `<${d.tag}#${d.elementId}>`;
    else if (d.className) {
        const cls = d.className.split(' ')[0];
        label = `<${d.tag}.${cls}>`;
    }

    return (
        <div
            className="dom-rf-node"
            style={{
                background: hovered ? bg.replace(/0\.\d+\)/, '0.28)') : bg,
                border: `2px solid ${border}`,
                boxShadow: hovered
                    ? `0 0 20px ${color}40, 0 4px 12px rgba(0,0,0,0.25)`
                    : `0 0 8px ${color}20`,
                transform: hovered ? 'scale(1.05)' : 'scale(1)',
            }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
        >
            <Handle type="target" position={Position.Top} className="dom-rf-handle" />

            <div className="dom-rf-tag mono" style={{ color }}>
                {label}
            </div>

            <div className="dom-rf-bar-track">
                <div
                    className="dom-rf-bar-fill"
                    style={{
                        width: `${Math.max(d.frictionScore * 100, 4)}%`,
                        background: color,
                    }}
                />
            </div>

            <div className="dom-rf-score" style={{ color }}>
                {pct}%
            </div>

            {hovered && d.text && (
                <div className="dom-rf-tooltip">
                    <div className="dom-rf-tooltip-text">{d.text}</div>
                    <div className="dom-rf-tooltip-meta">
                        {d.friction.toUpperCase()} · {d.childCount} children
                    </div>
                </div>
            )}

            <Handle type="source" position={Position.Bottom} className="dom-rf-handle" />
        </div>
    );
}

const nodeTypes = { domNode: DOMNodeComponent };

function layoutTree(nodes: GNNNode[], edges: { source: string; target: string }[]): { nodes: Node[]; edges: Edge[] } {
    const NODE_WIDTH = 140;
    const NODE_HEIGHT = 70;
    const H_GAP = 20;
    const V_GAP = 80;

    const childrenMap: Record<string, string[]> = {};
    const hasParent = new Set<string>();

    for (const edge of edges) {
        if (!childrenMap[edge.source]) childrenMap[edge.source] = [];
        childrenMap[edge.source].push(edge.target);
        hasParent.add(edge.target);
    }

    const roots = nodes.filter(n => !hasParent.has(n.id)).map(n => n.id);
    if (roots.length === 0 && nodes.length > 0) {
        roots.push(nodes[0].id);
    }

    const widthCache: Record<string, number> = {};

    function subtreeWidth(nodeId: string): number {
        if (widthCache[nodeId] !== undefined) return widthCache[nodeId];
        const children = childrenMap[nodeId] || [];
        if (children.length === 0) {
            widthCache[nodeId] = NODE_WIDTH;
            return NODE_WIDTH;
        }
        const total = children.reduce((sum, cid) => sum + subtreeWidth(cid), 0) + (children.length - 1) * H_GAP;
        widthCache[nodeId] = Math.max(NODE_WIDTH, total);
        return widthCache[nodeId];
    }

    const positions: Record<string, { x: number; y: number }> = {};

    function positionNode(nodeId: string, x: number, y: number) {
        positions[nodeId] = { x, y };
        const children = childrenMap[nodeId] || [];
        if (children.length === 0) return;

        const totalWidth = children.reduce((sum, cid) => sum + subtreeWidth(cid), 0) + (children.length - 1) * H_GAP;
        let startX = x + NODE_WIDTH / 2 - totalWidth / 2;

        for (const cid of children) {
            const cw = subtreeWidth(cid);
            positionNode(cid, startX + cw / 2 - NODE_WIDTH / 2, y + NODE_HEIGHT + V_GAP);
            startX += cw + H_GAP;
        }
    }

    let rootOffset = 0;
    for (const rootId of roots) {
        const w = subtreeWidth(rootId);
        positionNode(rootId, rootOffset + w / 2 - NODE_WIDTH / 2, 0);
        rootOffset += w + H_GAP * 3;
    }

    const nodeMap: Record<string, GNNNode> = {};
    for (const n of nodes) nodeMap[n.id] = n;

    const rfNodes: Node[] = nodes
        .filter(n => positions[n.id])
        .map(n => ({
            id: n.id,
            type: 'domNode',
            position: positions[n.id],
            data: {
                tag: n.tag,
                elementId: n.elementId,
                className: n.className,
                text: n.text,
                frictionScore: n.frictionScore,
                friction: n.friction,
                childCount: n.childCount,
            },
        }));

    const rfEdges: Edge[] = edges
        .filter(e => positions[e.source] && positions[e.target])
        .map((e, i) => {
            const targetNode = nodeMap[e.target];
            const score = targetNode?.frictionScore || 0;
            return {
                id: `edge-${i}`,
                source: e.source,
                target: e.target,
                style: {
                    stroke: frictionToColor(score),
                    strokeWidth: 2,
                    opacity: 0.7,
                },
                animated: score >= 0.5,
            };
        });

    return { nodes: rfNodes, edges: rfEdges };
}

export default function DOMTreeView({ gnn, frictionFilter = 'all' }: Props) {
    const { nodes, edges } = useMemo(() => {
        return buildViewGraph(gnn, { excludeTags: ['div'], filter: frictionFilter });
    }, [gnn, frictionFilter]);

    const miniMapNodeColor = useCallback((node: Node) => {
        const score = (node.data as { frictionScore: number }).frictionScore || 0;
        return frictionToColor(score);
    }, []);

    if (!gnn || nodes.length === 0) {
        return (
            <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
                <p style={{ color: 'var(--text-muted)', fontSize: '14px' }}>
                    No DOM tree data available for this filter.
                </p>
            </div>
        );
    }

    const maxDisplayNodes = 220;
    const displayNodes = nodes.slice(0, maxDisplayNodes);
    const displayNodeIds = new Set(displayNodes.map(n => n.id));
    const displayEdges = edges.filter(e => displayNodeIds.has(e.source) && displayNodeIds.has(e.target));
    const { nodes: initialNodes, edges: initialEdges } = layoutTree(displayNodes, displayEdges);

    const stats = { total: nodes.length, low: 0, medium: 0, high: 0 };
    nodes.forEach(n => stats[n.friction]++);

    return (
        <div className="animate-fade-in-up">
            <div className="grid-4" style={{ marginBottom: '20px' }}>
                <div className="card" style={{ padding: '16px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Visible Nodes</p>
                    <p className="mono" style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-primary)' }}>{stats.total}</p>
                </div>
                <div className="card" style={{ padding: '16px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Low Friction</p>
                    <p className="mono" style={{ fontSize: '24px', fontWeight: 800, color: '#22c55e' }}>{stats.low}</p>
                </div>
                <div className="card" style={{ padding: '16px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>Medium Friction</p>
                    <p className="mono" style={{ fontSize: '24px', fontWeight: 800, color: '#eab308' }}>{stats.medium}</p>
                </div>
                <div className="card" style={{ padding: '16px', textAlign: 'center' }}>
                    <p style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>High Friction</p>
                    <p className="mono" style={{ fontSize: '24px', fontWeight: 800, color: '#ef4444' }}>{stats.high}</p>
                </div>
            </div>

            <div className="card" style={{ padding: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
                <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    GNN Graph Friction Score
                </span>
                <span className="mono" style={{
                    fontSize: '20px',
                    fontWeight: 800,
                    color: frictionToColor(gnn.graph_score),
                }}>
                    {(gnn.graph_score * 100).toFixed(1)}%
                </span>
                <span style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    color: frictionToColor(gnn.graph_score),
                    padding: '2px 10px',
                    background: frictionToBg(gnn.graph_score),
                    borderRadius: '100px',
                }}>
                    {gnn.graph_friction}
                </span>
                {nodes.length > maxDisplayNodes && (
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', marginLeft: 'auto' }}>
                        Showing {maxDisplayNodes} of {nodes.length} nodes
                    </span>
                )}
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ width: '100%', height: '650px' }}>
                    <ReactFlow
                        nodes={initialNodes}
                        edges={initialEdges}
                        nodeTypes={nodeTypes}
                        fitView
                        fitViewOptions={{ padding: 0.2 }}
                        minZoom={0.08}
                        maxZoom={2.4}
                        defaultEdgeOptions={{ type: 'smoothstep' }}
                        proOptions={{ hideAttribution: true }}
                    >
                        <Background color="rgba(255,255,255,0.03)" gap={20} />
                        <Controls showInteractive={false} position="bottom-right" />
                        <MiniMap
                            nodeColor={miniMapNodeColor}
                            maskColor="rgba(10, 10, 15, 0.8)"
                            style={{
                                background: 'rgba(15, 15, 30, 0.9)',
                                border: '1px solid rgba(255,255,255,0.08)',
                            }}
                        />
                    </ReactFlow>
                </div>
            </div>

            <div className="card" style={{ padding: '16px', marginTop: '16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', justifyContent: 'center' }}>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontWeight: 600 }}>Friction Scale:</span>
                    <div className="dom-rf-scale">
                        <span style={{ fontSize: '11px', color: '#22c55e' }}>0%</span>
                        <div className="dom-rf-gradient" />
                        <span style={{ fontSize: '11px', color: '#ef4444' }}>100%</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
