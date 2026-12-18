import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
  "id": "195",
  "slug": "llm-synthetic-test-case-generator",
  "title": "Generating Adversarial and Edge-Case Synthetic Eval Datasets",
  "description": "Generates diverse, grounded, and adversarial synthetic evaluation datasets using taxonomy-guided combinatorial sampling, persona variation, and quality-filtering gates.",
  "category": "AI, LLM & Agent Engineering",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Domain & Capability Spec",
      "detail": "Supported intents, tools, policy boundaries, and known failure modes."
    },
    {
      "field": "Source Corpus (if RAG)",
      "detail": "Real documents/chunks to anchor factual and unanswerable questions."
    },
    {
      "field": "Scenario Taxonomy",
      "detail": "Dimensions to vary (persona, tone, ambiguity, adversarial injection, boundary inputs)."
    },
    {
      "field": "Target Dataset Size",
      "detail": "Desired case count per slice and human review capacity."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Construct a Combinatorial Scenario Matrix",
      "actions": [
        "Enumerate axes: `Intent` (lookup, compare, troubleshoot, out-of-scope), `Persona` (novice, hurried, adversarial, non-native), and `Data Condition` (clean, typo-heavy, conflicting docs, missing context).",
        "Assign target quotas per cell so edge cases and refusals are well-represented."
      ]
    },
    {
      "stepTitle": "Generate Grounded and Unanswerable Cases",
      "actions": [
        "For RAG, sample real document chunks (including multi-chunk pairs for synthesis) and generate questions whose answers depend strictly on those chunks.",
        "Generate explicit unanswerable/near-miss questions (for example, asking about a feature in v3 when docs only cover v2) to test abstention."
      ]
    },
    {
      "stepTitle": "Synthesize Adversarial & Formatting Edge Cases",
      "actions": [
        "Create indirect prompt-injection samples embedded in mock emails/documents, boundary-length inputs, and ambiguous multi-intent queries.",
        "Include expected behavioral invariants (for example, `must_refuse: true`, `must_not_call_tool: delete_user`)."
      ]
    },
    {
      "stepTitle": "Filter, Deduplicate, and Verify Quality",
      "actions": [
        "Run semantic deduplication (cosine similarity threshold, e.g., `> 0.88`) to prune near-duplicate synthetic questions.",
        "Validate each generated case with an automated critic checking realism, non-triviality, and label consistency."
      ]
    },
    {
      "stepTitle": "Human-Spot-Check Before Locking",
      "actions": [
        "Have a human reviewer inspect a 15% to 20% stratified sample to catch unrealistic phrasing or wrong expected labels.",
        "Tag synthetic items clearly (`origin: synthetic`) so they can be tracked separately from real production traces."
      ]
    }
  ],
  "rules": [
    "Diversity Quota Rule: Cap any single intent or phrasing template at <= 10% of the synthetic dataset.",
    "Unanswerable Ratio: Include at least 15% to 20% unanswerable or out-of-scope cases in RAG/assistant evals to prevent over-eager guessing.",
    "Provenance Tagging: Always tag `origin: synthetic` vs. `origin: production` in eval metadata."
  ],
  "pitfalls": [
    "Generating 'synthetic questions' that copy exact sentences from the source chunk, making retrieval artificially easy.",
    "Training or tuning prompts on the exact same synthetic generator style used for evaluation.",
    "Skipping deduplication and ending up with 40 paraphrases of the same easy question."
  ],
  "checklist": [
    "Scenario taxonomy matrix with per-slice quotas.",
    "Grounded + adversarial + unanswerable dataset generator script.",
    "Semantic deduplication and quality-critic filter.",
    "Versioned JSONL eval file with `origin` tags and human spot-check sign-off."
  ]
};

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
