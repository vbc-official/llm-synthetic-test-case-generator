#!/usr/bin/env python3
"""Python runner and input validator for llm-synthetic-test-case-generator."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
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
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
