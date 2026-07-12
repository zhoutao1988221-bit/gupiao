export interface PipelineStage {
  id: string;
  label: string;
  description: string;
  order: number;
  lane: string;
  optional: boolean;
  enabledByDefault: boolean;
  inputs: string[];
  outputs: string[];
  fallbackStrategy: string;
  configKey: string | null;
  isEnabled: boolean;
}

export interface PipelineEdge {
  id: string;
  from: string;
  to: string;
  kind: string;
}

export interface PipelineLane {
  id: string;
  label: string;
  order: number;
}

export interface PipelineOrchestration {
  lanes: PipelineLane[];
  stages: PipelineStage[];
  edges: PipelineEdge[];
}