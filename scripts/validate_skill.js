#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
