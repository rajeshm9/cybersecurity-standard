import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Bot,
  CheckCircle2,
  Columns3,
  Filter,
  GitCompare,
  Moon,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Target,
  TerminalSquare
} from "lucide-react";
import { useMemo, useState } from "react";
import { loadStandards } from "./contentLoader";
import type { Control, ControlSeverity, Standard, StandardCategory } from "./types";

const standards = loadStandards();
const allCategories = Array.from(new Set(standards.map((standard) => standard.category)));
const allDomains = Array.from(
  new Set(standards.flatMap((standard) => standard.controls.map((control) => control.domain)))
).sort();
const severities: ControlSeverity[] = ["Critical", "High", "Medium", "Low"];
const assessmentOptions = [
  { value: "yes", label: "Yes", multiplier: 1 },
  { value: "partial", label: "Partial", multiplier: 0.5 },
  { value: "no", label: "No", multiplier: 0 },
  { value: "na", label: "N/A", multiplier: null }
] as const;

type AssessmentStatus = (typeof assessmentOptions)[number]["value"];

const severityPoints: Record<ControlSeverity, number> = {
  Critical: 25,
  High: 20,
  Medium: 15,
  Low: 10
};

function scoreRisk(likelihood: number, impact: number) {
  const score = likelihood * impact;
  if (score >= 16) return "risk-critical";
  if (score >= 10) return "risk-high";
  if (score >= 5) return "risk-medium";
  return "risk-low";
}

const defaultScoreBands = [
  { min: 85, label: "Implemented" },
  { min: 65, label: "Mostly Implemented" },
  { min: 40, label: "Partially Implemented" },
  { min: 0, label: "Needs Attention" }
];

function scoreLabel(score: number, bands = defaultScoreBands) {
  const match = [...bands].sort((left, right) => right.min - left.min).find((band) => score >= band.min);
  return match?.label ?? "Needs Attention";
}

function buildChecklist(standard: Standard, pointsBySeverity: Record<ControlSeverity, number>) {
  return standard.controls.map((control) => ({
    id: control.id,
    title: control.title,
    domain: control.domain,
    severity: control.severity,
    owner: control.owner,
    points: pointsBySeverity[control.severity],
    implementation: control.implementation,
    evidence: control.evidence,
    automatedChecks: control.automatedChecks
  }));
}

function MarkdownBlock({ markdown }: { markdown?: string }) {
  if (!markdown) return null;
  return (
    <div className="markdown">
      {markdown.split("\n").map((line, index) => {
        if (line.startsWith("### ")) return <h3 key={index}>{line.replace("### ", "")}</h3>;
        if (line.startsWith("## ")) return <h2 key={index}>{line.replace("## ", "")}</h2>;
        if (line.startsWith("# ")) return <h1 key={index}>{line.replace("# ", "")}</h1>;
        if (line.startsWith("- ")) return <p key={index} className="markdown-bullet">{line.replace("- ", "")}</p>;
        if (!line.trim()) return <div key={index} className="markdown-gap" />;
        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="metric">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function ControlCard({ control }: { control: Control }) {
  return (
    <motion.article layout className="control-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <div className="control-card__top">
        <span className="code">{control.id}</span>
        <span className={`severity severity-${control.severity.toLowerCase()}`}>{control.severity}</span>
      </div>
      <h3>{control.title}</h3>
      <p>{control.summary}</p>
      <div className="pill-row">
        <span>{control.domain}</span>
        <span>{control.maturity}</span>
        <span>{control.owner}</span>
      </div>
      <details>
        <summary>Evidence and automation</summary>
        <div className="detail-grid">
          <div>
            <h4>Evidence</h4>
            {control.evidence.map((item) => <p key={item}>{item}</p>)}
          </div>
          <div>
            <h4>Automated Checks</h4>
            {control.automatedChecks.map((item) => <p key={item}>{item}</p>)}
          </div>
          <div>
            <h4>DevSecOps</h4>
            {control.devsecopsExamples.map((item) => <p key={item}>{item}</p>)}
          </div>
          <div>
            <h4>AI Prompts</h4>
            {control.aiPrompts.map((item) => <p key={item}>{item}</p>)}
          </div>
        </div>
      </details>
    </motion.article>
  );
}

function ArchitectureDiagram({ standard }: { standard: Standard }) {
  return (
    <section className="panel">
      <div className="section-title">
        <Columns3 size={18} />
        <h2>Architecture Diagram</h2>
      </div>
      <div className="architecture">
        {["Strategy", "Platform", "Controls", "Evidence"].map((layer) => (
          <div className="architecture__lane" key={layer}>
            <span>{layer}</span>
            {standard.architecture.nodes
              .filter((node) => node.layer === layer)
              .map((node) => (
                <motion.div whileHover={{ scale: 1.03 }} className="architecture__node" key={node.id}>
                  {node.label}
                </motion.div>
              ))}
          </div>
        ))}
      </div>
      <p className="muted">
        Flow: {standard.architecture.edges.map((edge) => `${edge.from} -> ${edge.to}`).join(" | ")}
      </p>
    </section>
  );
}

function RiskMatrix({ standard }: { standard: Standard }) {
  return (
    <section className="panel">
      <div className="section-title">
        <Target size={18} />
        <h2>Risk Matrix</h2>
      </div>
      <div className="risk-grid">
        {standard.riskMatrix.map((risk) => (
          <div className={`risk-card ${scoreRisk(risk.likelihood, risk.impact)}`} key={risk.scenario}>
            <strong>{risk.likelihood * risk.impact}</strong>
            <span>{risk.scenario}</span>
            <p>{risk.treatment}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ComparePanel({ selected }: { selected: Standard[] }) {
  if (selected.length < 2) {
    return (
      <section className="panel empty-state">
        <GitCompare size={22} />
        <p>Select at least two standards to compare control domains, automation coverage, risk posture, and mappings.</p>
      </section>
    );
  }

  return (
    <section className="panel comparison-table">
      <div className="section-title">
        <GitCompare size={18} />
        <h2>Comparison Mode</h2>
      </div>
      <div className="table">
        <div className="table-row table-head">
          <span>Standard</span>
          <span>Controls</span>
          <span>Critical/High</span>
          <span>Mappings</span>
          <span>Primary Owner</span>
        </div>
        {selected.map((standard) => (
          <div className="table-row" key={standard.id}>
            <span>{standard.name}</span>
            <span>{standard.controls.length}</span>
            <span>{standard.controls.filter((control) => ["Critical", "High"].includes(control.severity)).length}</span>
            <span>{Object.keys(standard.complianceMapping).join(", ")}</span>
            <span>{standard.owner}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

function AssessmentPanel({ standard }: { standard: Standard }) {
  const statusOptions = standard.checklistScoring?.statuses ?? assessmentOptions;
  const pointsBySeverity = { ...severityPoints, ...standard.checklistScoring?.severityPoints };
  const checklist = useMemo(() => buildChecklist(standard, pointsBySeverity), [pointsBySeverity, standard]);
  const [answers, setAnswers] = useState<Record<string, AssessmentStatus>>({});
  const answeredCount = checklist.filter((item) => answers[item.id]).length;
  const completion = Math.round((answeredCount / checklist.length) * 100);
  const score = checklist.reduce(
    (total, item) => {
      const answer = answers[item.id];
      const option = statusOptions.find((candidate) => candidate.value === answer);
      if (!option || option.multiplier === null) return total;

      return {
        earned: total.earned + item.points * option.multiplier,
        possible: total.possible + item.points
      };
    },
    { earned: 0, possible: 0 }
  );
  const scorePercent = score.possible ? Math.round((score.earned / score.possible) * 100) : 0;

  return (
    <section className="panel">
      <div className="section-title">
        <CheckCircle2 size={18} />
        <h2>Implementation Checklist</h2>
      </div>
      <div className="score-summary">
        <Metric label="Checklist Complete" value={`${completion}%`} />
        <Metric label="Implementation Score" value={`${scorePercent}%`} />
        <Metric label="Points Earned" value={`${score.earned}/${score.possible}`} />
      </div>
      <div className="progress"><span style={{ width: `${completion}%` }} /></div>
      <p className="assessment-result">
        {scoreLabel(scorePercent, standard.checklistScoring?.scoreBands)}: mark each control as Yes, Partial, No, or N/A. N/A controls are excluded from the score.
      </p>
      {standard.checklistScoring && (
        <div className="scoring-model">
          <strong>Scoring Method</strong>
          <p>{standard.checklistScoring.method}</p>
          <div className="tag-row">
            {Object.entries(pointsBySeverity).map(([severityName, points]) => (
              <span key={severityName}>{severityName}: {points} pts</span>
            ))}
          </div>
        </div>
      )}
      {checklist.map((item) => (
        <article className="assessment-item" key={item.id}>
          <div className="assessment-item__main">
            <div className="control-card__top">
              <span className="code">{item.id}</span>
              <span className={`severity severity-${item.severity.toLowerCase()}`}>{item.points} pts</span>
            </div>
            <strong>{item.title}</strong>
            <small>{item.domain} / {item.owner}</small>
            <div className="checklist-detail">
              <div>
                <h4>Implementation</h4>
                {item.implementation.map((step) => <p key={step}>{step}</p>)}
              </div>
              <div>
                <h4>Evidence</h4>
                {item.evidence.map((evidence) => <p key={evidence}>{evidence}</p>)}
              </div>
              <div>
                <h4>Automated Checks</h4>
                {item.automatedChecks.map((check) => <p key={check}>{check}</p>)}
              </div>
            </div>
          </div>
          <div className="assessment-options" role="group" aria-label={`${item.title} implementation status`}>
            {statusOptions.map((option) => (
              <label className={answers[item.id] === option.value ? "selected" : ""} key={option.value}>
                <input
                  type="radio"
                  name={`assessment-${standard.id}-${item.id}`}
                  checked={answers[item.id] === option.value}
                  onChange={() => setAnswers({ ...answers, [item.id]: option.value })}
                />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
        </article>
      ))}
      <div className="question-bank">
        <h3>Review Questions</h3>
        {standard.assessmentQuestions.map((item) => (
          <p key={item.question}><strong>{item.question}</strong> {item.answer}</p>
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [activeId, setActiveId] = useState(standards[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<StandardCategory | "All">("All");
  const [domain, setDomain] = useState("All");
  const [severity, setSeverity] = useState<ControlSeverity | "All">("All");
  const [mode, setMode] = useState<"explore" | "learn" | "assess" | "compare">("explore");
  const [dark, setDark] = useState(true);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  const active = standards.find((standard) => standard.id === activeId) ?? standards[0];

  const filteredStandards = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return standards.filter((standard) => {
      const matchesCategory = category === "All" || standard.category === category;
      const matchesQuery =
        !normalized ||
        [standard.name, standard.executiveSummary, standard.tags.join(" ")]
          .join(" ")
          .toLowerCase()
          .includes(normalized) ||
        standard.controls.some((control) =>
          [control.id, control.title, control.summary, control.domain].join(" ").toLowerCase().includes(normalized)
        );
      return matchesCategory && matchesQuery;
    });
  }, [category, query]);

  const filteredControls = useMemo(() => {
    return active.controls.filter((control) => {
      const matchesDomain = domain === "All" || control.domain === domain;
      const matchesSeverity = severity === "All" || control.severity === severity;
      const matchesQuery =
        !query.trim() ||
        [control.id, control.title, control.summary, control.domain, control.owner]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase());
      return matchesDomain && matchesSeverity && matchesQuery;
    });
  }, [active, domain, query, severity]);

  const compared = standards.filter((standard) => compareIds.includes(standard.id));
  const totalControls = standards.reduce((sum, standard) => sum + standard.controls.length, 0);

  return (
    <div className={dark ? "app theme-dark" : "app theme-light"}>
      <aside className="sidebar">
        <div className="brand">
          <ShieldCheck />
          <div>
            <strong>Cyber Standards</strong>
            <span>Data-driven assurance</span>
          </div>
        </div>
        <div className="search-box">
          <Search size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search controls, risks, mappings" />
        </div>
        <div className="filter-stack">
          <label>
            <Filter size={16} />
            <select value={category} onChange={(event) => setCategory(event.target.value as StandardCategory | "All")}>
              <option>All</option>
              {allCategories.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <SlidersHorizontal size={16} />
            <select value={domain} onChange={(event) => setDomain(event.target.value)}>
              <option>All</option>
              {allDomains.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            <Target size={16} />
            <select value={severity} onChange={(event) => setSeverity(event.target.value as ControlSeverity | "All")}>
              <option>All</option>
              {severities.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
        </div>
        <nav className="standard-list">
          {filteredStandards.map((standard) => (
            <button className={standard.id === active.id ? "active" : ""} onClick={() => setActiveId(standard.id)} key={standard.id}>
              <span>{standard.name}</span>
              <small>{standard.version} / {standard.controls.length} controls</small>
            </button>
          ))}
        </nav>
      </aside>

      <main>
        <header className="hero">
          <div>
            <span className="eyebrow">Framework-agnostic GRC, engineering, and AI workflows</span>
            <h1>{active.name}</h1>
            <p>{active.executiveSummary}</p>
            <div className="hero-actions">
              <button onClick={() => setDark(!dark)}>{dark ? <Sun size={18} /> : <Moon size={18} />}{dark ? "Light" : "Dark"}</button>
              <button onClick={() => setCompareIds((ids) => ids.includes(active.id) ? ids.filter((id) => id !== active.id) : [...ids, active.id])}>
                <GitCompare size={18} />{compareIds.includes(active.id) ? "Remove Compare" : "Compare"}
              </button>
            </div>
          </div>
          <div className="hero-metrics">
            <Metric label="Frameworks" value={standards.length} />
            <Metric label="Controls" value={totalControls} />
            <Metric label="Active Filter" value={filteredControls.length} />
          </div>
        </header>

        <div className="mode-tabs">
          {[
            ["explore", ShieldCheck, "Explore"],
            ["learn", BookOpen, "Learning"],
            ["assess", CheckCircle2, "Assessment"],
            ["compare", GitCompare, "Compare"]
          ].map(([key, Icon, label]) => (
            <button className={mode === key ? "active" : ""} onClick={() => setMode(key as typeof mode)} key={String(key)}>
              <Icon size={18} />{String(label)}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={`${active.id}-${mode}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            {mode === "compare" ? (
              <ComparePanel selected={compared} />
            ) : (
              <div className="content-grid">
                <section className="panel executive">
                  <div className="section-title">
                    <ShieldCheck size={18} />
                    <h2>Executive Summary</h2>
                  </div>
                  <p>{active.executiveSummary}</p>
                  <div className="tag-row">{active.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
                </section>
                <ArchitectureDiagram standard={active} />
                <RiskMatrix standard={active} />

                {mode === "learn" && (
                  <section className="panel">
                    <div className="section-title">
                      <BookOpen size={18} />
                      <h2>Learning Mode</h2>
                    </div>
                    {active.learningObjectives.map((item) => <p className="learning-item" key={item}>{item}</p>)}
                    <MarkdownBlock markdown={active.markdownGuide} />
                  </section>
                )}

                {mode === "assess" && <AssessmentPanel standard={active} />}

                <section className="panel wide">
                  <div className="section-title">
                    <TerminalSquare size={18} />
                    <h2>Implementation, Checks, and DevSecOps</h2>
                  </div>
                  <div className="triple-grid">
                    <div>
                      <h3>Implementation Guide</h3>
                      {active.implementationGuide.map((item) => <p key={item}>{item}</p>)}
                    </div>
                    <div>
                      <h3>Automated Checks</h3>
                      {active.automatedChecks.map((item) => <p key={item}>{item}</p>)}
                    </div>
                    <div>
                      <h3>DevSecOps Examples</h3>
                      {active.devsecopsExamples.map((item) => <p key={item}>{item}</p>)}
                    </div>
                  </div>
                </section>

                <section className="panel wide">
                  <div className="section-title">
                    <Bot size={18} />
                    <h2>AI Assistant Integration</h2>
                  </div>
                  <p>{active.aiAssistant.role}</p>
                  <div className="prompt-grid">
                    {active.aiAssistant.starterPrompts.map((prompt) => <button key={prompt}>{prompt}</button>)}
                  </div>
                  <div className="tag-row">{active.aiAssistant.guardrails.map((guardrail) => <span key={guardrail}>{guardrail}</span>)}</div>
                </section>

                <section className="controls-section wide">
                  <div className="section-title">
                    <SlidersHorizontal size={18} />
                    <h2>Control Details</h2>
                  </div>
                  <div className="control-grid">
                    {filteredControls.map((control) => <ControlCard control={control} key={control.id} />)}
                  </div>
                </section>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
