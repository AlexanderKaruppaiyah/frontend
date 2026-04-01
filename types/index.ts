// TypeScript types for the UX Friction Analyzer

export interface UserRequirements {
  u_perf: number;      // 0-1: how much user cares about performance
  u_clarity: number;   // 0-1: how much user cares about clarity
  u_structure: number; // 0-1: how much user cares about structure
}

export interface AnalyzeRequest {
  url: string;
  user_requirements: UserRequirements;
  user_requirements_text?: string;
  crawl_all_pages?: boolean;
  max_pages?: number;
}

export interface CrawlSummary {
  discovered: number;
  visited: number;
  successful: number;
  failed: number;
}

export interface CrawlMetadata {
  crawl_all_pages: boolean;
  max_pages: number;
  summary: CrawlSummary;
}

export interface CoreScores {
  S_struct: number;
  S_runtime: number;
  S_semantic: number;
  UX_penalized: number;
}

export interface DerivedMetrics {
  navigational_efficiency: number;
  operational_efficiency: number;
  accessibility_readiness: number;
  clarity_score: number;
  cognitive_load_index: number;
  flow_complexity_score: number;
}

export interface StructuralDetails {
  S_struct: number;
  max_depth: number;
  avg_depth: number;
  branching_factor: number;
  interaction_density: number;
  heading_inconsistency: number;
  visual_density: number;
  node_count: number;
}

export interface RuntimeDetails {
  S_runtime: number;
  load_time_ms: number;
  fmp_ms: number;
  tti_ms: number;
  long_task_count: number;
  layout_shift_count: number;
  resource_count: number;
  js_blocking_ms: number;
}

export interface SemanticDetails {
  S_semantic: number;
  readability: number;
  redundancy_index: number;
  coherence_proxy: number;
  segment_count: number;
  total_word_count: number;
}

export interface PenalizationDetails {
  UX_penalized: number;
  alpha: number;
  beta: number;
  gamma: number;
  tau_struct: number;
  tau_runtime: number;
  struct_penalty: number;
  runtime_penalty: number;
  clarity_bonus: number;
  raw_score?: number;
  requirement_penalty?: number;
}

export interface TradeoffDetails {
  imbalance: number;
  efficiency: number;
  weighted_struct: number;
  weighted_runtime: number;
  weighted_clarity_inv: number;
}

export interface Recommendation {
  priority: number;
  area: 'Performance' | 'Structure' | 'Clarity' | 'General';
  action: string;
  rationale: string;
}

export interface RecommendationsResult {
  diagnosis: string;
  friction_severity: 'Low' | 'Medium' | 'High' | 'Critical';
  recommendations: Recommendation[];
}

export interface GNNNode {
  id: string;
  tag: string;
  elementId: string;
  className: string;
  text: string;
  depth: number;
  frictionScore: number;
  friction: 'low' | 'medium' | 'high';
  childCount: number;
  parentId: string | null;
}

export interface GNNEdge {
  source: string;
  target: string;
}

export interface GNNResult {
  graph_score: number;
  graph_friction: string;
  nodes: GNNNode[];
  edges: GNNEdge[];
}

export interface OverlayRegion {
  nodeId: string;
  tag: string;
  text: string;
  depth: number;
  frictionScore: number;
  friction: 'low' | 'medium' | 'high';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OverlayPageImage {
  index: number;
  offset_y: number;
  width: number;
  height: number;
  image_base64: string;
  page_url: string;
}

export interface VisualizationOverlay {
  image_base64: string | null;
  page_width: number;
  page_height: number;
  pages?: OverlayPageImage[];
  regions: OverlayRegion[];
  regions_by_page?: Record<string, any[]>;
  overlays_by_page?: Record<string, OverlayRegion[]>;
}

export interface VisualizationOutput {
  scores: {
    structural: number;
    semantic: number;
    penalties: number;
    final: number;
  };
  friction_zones: {
    structural: string;
    semantic: string;
    overall: string;
  };
  gnn: GNNResult | null;
  overlay?: VisualizationOverlay;
}

export interface AnalyzeResponse {
  url: string;
  status: 'success' | 'failed';
  error?: string;
  scrape_error?: string | null;
  analysis_time_seconds: number;
  pages_analyzed?: number;
  analyzed_page_urls?: string[];
  crawl?: CrawlMetadata;
  user_requirements: UserRequirements;
  user_requirements_text?: string;
  scores: CoreScores;
  derived_metrics: DerivedMetrics;
  structural: StructuralDetails;
  runtime: RuntimeDetails;
  semantic: SemanticDetails;
  penalization: PenalizationDetails;
  user_requirement_text_analysis?: {
    harmful_to_usability: boolean;
    requirement_penalty: number;
    reason: string;
    source: string;
  };
  tradeoff: TradeoffDetails;
  recommendations: RecommendationsResult;
  visualization?: VisualizationOutput;
}
