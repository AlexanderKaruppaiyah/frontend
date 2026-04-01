import { GNNEdge, GNNNode, GNNResult } from '@/types';

export type FrictionFilter = 'all' | 'low' | 'medium' | 'high';

export interface ViewGraph {
    nodes: GNNNode[];
    edges: GNNEdge[];
    roots: GNNNode[];
    childMap: Map<string, GNNNode[]>;
}

function createVisibleParentMap(nodeMap: Map<string, GNNNode>, excludedTags: Set<string>): Map<string, string | null> {
    const parentMap = new Map<string, string | null>();

    for (const node of nodeMap.values()) {
        if (excludedTags.has(node.tag)) {
            continue;
        }

        let cursor = node.parentId;
        let visibleParent: string | null = null;

        while (cursor) {
            const parentNode = nodeMap.get(cursor);
            if (!parentNode) {
                break;
            }
            if (!excludedTags.has(parentNode.tag)) {
                visibleParent = parentNode.id;
                break;
            }
            cursor = parentNode.parentId;
        }

        parentMap.set(node.id, visibleParent);
    }

    return parentMap;
}

export function buildViewGraph(
    gnn: GNNResult | null,
    options?: { excludeTags?: string[]; filter?: FrictionFilter }
): ViewGraph {
    if (!gnn || gnn.nodes.length === 0) {
        return {
            nodes: [],
            edges: [],
            roots: [],
            childMap: new Map<string, GNNNode[]>(),
        };
    }

    const excludedTags = new Set((options?.excludeTags ?? ['div']).map(t => t.toLowerCase()));
    const filter = options?.filter ?? 'all';

    const nodeMap = new Map<string, GNNNode>();
    for (const node of gnn.nodes) {
        nodeMap.set(node.id, node);
    }

    const visibleParentMap = createVisibleParentMap(nodeMap, excludedTags);

    const visibleNodes = gnn.nodes.filter(node => !excludedTags.has(node.tag));
    const visibleNodeMap = new Map<string, GNNNode>();
    for (const node of visibleNodes) {
        visibleNodeMap.set(node.id, node);
    }

    const keptNodeIds = new Set<string>();
    if (filter === 'all') {
        for (const node of visibleNodes) {
            keptNodeIds.add(node.id);
        }
    } else {
        for (const node of visibleNodes) {
            if (node.friction === filter) {
                keptNodeIds.add(node.id);
                let parentId = visibleParentMap.get(node.id) ?? null;
                while (parentId) {
                    keptNodeIds.add(parentId);
                    parentId = visibleParentMap.get(parentId) ?? null;
                }
            }
        }
    }

    const edges: GNNEdge[] = [];
    for (const node of visibleNodes) {
        const parentId = visibleParentMap.get(node.id) ?? null;
        if (!parentId) {
            continue;
        }
        if (keptNodeIds.has(parentId) && keptNodeIds.has(node.id)) {
            edges.push({ source: parentId, target: node.id });
        }
    }

    const nodes = visibleNodes
        .filter(node => keptNodeIds.has(node.id))
        .map(node => ({
            ...node,
            parentId: (visibleParentMap.get(node.id) ?? null),
        }));

    const nodeLookup = new Map<string, GNNNode>();
    for (const node of nodes) {
        nodeLookup.set(node.id, node);
    }

    const childMap = new Map<string, GNNNode[]>();
    for (const edge of edges) {
        const child = nodeLookup.get(edge.target);
        if (!child) {
            continue;
        }
        const existing = childMap.get(edge.source) || [];
        existing.push(child);
        childMap.set(edge.source, existing);
    }

    const roots = nodes.filter(n => !n.parentId || !nodeLookup.has(n.parentId));

    return {
        nodes,
        edges,
        roots,
        childMap,
    };
}
