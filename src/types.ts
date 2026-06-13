export type StandardCategory =
  | "Governance"
  | "Cloud"
  | "Engineering"
  | "Threat Intelligence"
  | "Privacy"
  | "Audit";

export type ControlMaturity = "Foundational" | "Managed" | "Optimized";
export type ControlSeverity = "Critical" | "High" | "Medium" | "Low";

export interface ArchitectureNode {
  id: string;
  label: string;
  layer: "Strategy" | "Platform" | "Controls" | "Evidence";
}

export interface ArchitectureEdge {
  from: string;
  to: string;
}

export interface Control {
  id: string;
  title: string;
  domain: string;
  severity: ControlSeverity;
  maturity: ControlMaturity;
  owner: string;
  summary: string;
  evidence: string[];
  mappings: Record<string, string[]>;
  implementation: string[];
  automatedChecks: string[];
  devsecopsExamples: string[];
  aiPrompts: string[];
}

export interface ChecklistScoring {
  method: string;
  statuses: Array<{
    value: "yes" | "partial" | "no" | "na";
    label: string;
    multiplier: number | null;
  }>;
  severityPoints: Partial<Record<ControlSeverity, number>>;
  scoreBands: Array<{
    min: number;
    label: string;
  }>;
}

export interface RiskItem {
  scenario: string;
  likelihood: 1 | 2 | 3 | 4 | 5;
  impact: 1 | 2 | 3 | 4 | 5;
  treatment: string;
}

export interface Standard {
  id: string;
  name: string;
  version: string;
  category: StandardCategory;
  owner: string;
  tags: string[];
  executiveSummary: string;
  architecture: {
    nodes: ArchitectureNode[];
    edges: ArchitectureEdge[];
  };
  controls: Control[];
  checklistScoring?: ChecklistScoring;
  complianceMapping: Record<string, string[]>;
  riskMatrix: RiskItem[];
  implementationGuide: string[];
  automatedChecks: string[];
  devsecopsExamples: string[];
  aiAssistant: {
    role: string;
    starterPrompts: string[];
    guardrails: string[];
  };
  learningObjectives: string[];
  assessmentQuestions: Array<{
    question: string;
    answer: string;
  }>;
  markdownGuide?: string;
}
