export interface SkillDetail {
  name: string;
  displayName: string;
  description: string;
  instructions: string;
  category: string;
  coreRules: number[];
  requiredTools: string[];
  aliases: string[];
  enabled: boolean;
  source: string;
  entrypoint: string;
  userInvocable: boolean;
  defaultActive: boolean;
  defaultRouter: boolean;
  defaultPriority: number;
  marketRegimes: string[];
}

export interface SkillCreateRequest {
  name: string;
  displayName: string;
  description: string;
  instructions: string;
  category?: string;
  coreRules?: number[];
  requiredTools?: string[];
  aliases?: string[];
  defaultActive?: boolean;
  defaultRouter?: boolean;
  defaultPriority?: number;
  marketRegimes?: string[];
}

export interface SkillUpdateRequest {
  displayName?: string;
  description?: string;
  instructions?: string;
  category?: string;
  coreRules?: number[];
  requiredTools?: string[];
  aliases?: string[];
  defaultActive?: boolean;
  defaultRouter?: boolean;
  defaultPriority?: number;
  marketRegimes?: string[];
}

export interface SkillListResponse {
  skills: SkillDetail[];
  total: number;
}

export interface SkillDeleteResponse {
  deleted: boolean;
}

export interface BlueprintDimension {
  name: string;
  objective: string;
  checkpoints: string[];
}

export interface BlueprintDetail {
  region: string;
  title: string;
  positioning: string;
  principles: string[];
  dimensions: BlueprintDimension[];
  actionFramework: string[];
}

export interface BlueprintUpdateRequest {
  title?: string;
  positioning?: string;
  principles?: string[];
  dimensions?: BlueprintDimension[];
  actionFramework?: string[];
}

export interface BlueprintListResponse {
  blueprints: BlueprintDetail[];
  total: number;
}

export interface ToolParameterDetail {
  name: string;
  type: string;
  description: string;
  required: boolean;
  enum?: string[];
  default?: unknown;
}

export interface ToolDefineDetail {
  name: string;
  description: string;
  parameters: ToolParameterDetail[];
  category: string;
}

export interface ToolListResponse {
  tools: ToolDefineDetail[];
  total: number;
}

