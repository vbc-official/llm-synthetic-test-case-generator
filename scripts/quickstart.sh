#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="195"
SKILL_SLUG="llm-synthetic-test-case-generator"
REPO_URL="https://github.com/vbc-official/llm-synthetic-test-case-generator.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Domain & Capability Spec" "Supported intents, tools, policy boundaries, and known failure modes."
  printf '  - %s: %s\n' "Source Corpus (if RAG)" "Real documents/chunks to anchor factual and unanswerable questions."
  printf '  - %s: %s\n' "Scenario Taxonomy" "Dimensions to vary (persona, tone, ambiguity, adversarial injection, boundary inputs)."
  printf '  - %s: %s\n' "Target Dataset Size" "Desired case count per slice and human review capacity."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Scenario taxonomy matrix with per-slice quotas."
  printf '%s\n' "2. [ ] Grounded + adversarial + unanswerable dataset generator script."
  printf '%s\n' "3. [ ] Semantic deduplication and quality-critic filter."
  printf '%s\n' "4. [ ] Versioned JSONL eval file with `origin` tags and human spot-check sign-off."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
