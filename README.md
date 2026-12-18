# Generating Adversarial and Edge-Case Synthetic Eval Datasets (Sinh tập dữ liệu đánh giá tổng hợp đối kháng và trường hợp biên)

> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-synthetic-test-case-generator` | **License:** MIT

- **EN:** Generates diverse, grounded, and adversarial synthetic evaluation datasets using taxonomy-guided combinatorial sampling, persona variation, and quality-filtering gates.
- **VI:** **Sinh tập dữ liệu đánh giá tổng hợp đối kháng và trường hợp biên** - Tạo tập dữ liệu đánh giá tổng hợp đa dạng, bám thực tế và mang tính đối kháng bằng lấy mẫu tổ hợp theo phân loại, biến thể nhân vật và cổng lọc chất lượng.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Generating Adversarial and Edge-Case Synthetic Eval Datasets** (**Sinh tập dữ liệu đánh giá tổng hợp đối kháng và trường hợp biên**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Launching a new AI feature with little or no historical production traffic to test against.
- Expanding thin eval coverage on rare edge cases, prompt injections, multi-language typos, or unanswerable queries.
- Stress-testing RAG and tool-calling agents before public release.

**Sample Prompts (EN / VI):**
- *"Use `llm-synthetic-test-case-generator` to execute Generating Adversarial and Edge-Case Synthetic Eval Datasets for my current project."*
- *"Áp dụng skill `llm-synthetic-test-case-generator` (Sinh tập dữ liệu đánh giá tổng hợp đối kháng và trường hợp biên) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Generating Adversarial and Edge-Case Synthetic Eval Datasets."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Never prompt an LLM with 'generate 100 test cases' unguided; that produces repetitive, overly clean, easy examples.
- Drive diversity systematically using an explicit scenario matrix (intent x user persona x difficulty x failure mode).
- Ground synthetic RAG questions in actual corpus documents and verify answerability before adding them to the dataset.
- Filter and deduplicate generated cases so every item tests a distinct, realistic behavior.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Domain & Capability Spec** | Supported intents, tools, policy boundaries, and known failure modes. |
| **Source Corpus (if RAG)** | Real documents/chunks to anchor factual and unanswerable questions. |
| **Scenario Taxonomy** | Dimensions to vary (persona, tone, ambiguity, adversarial injection, boundary inputs). |
| **Target Dataset Size** | Desired case count per slice and human review capacity. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Domain & Capability Spec": "<Supported intents, tools, policy boundaries, and>",
  "Source Corpus (if RAG)": "<Real documents/chunks to anchor factual and unan>",
  "Scenario Taxonomy": "<Dimensions to vary (persona, tone, ambiguity, ad>",
  "Target Dataset Size": "<Desired case count per slice and human review ca>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Construct a Combinatorial Scenario Matrix
  - Enumerate axes: `Intent` (lookup, compare, troubleshoot, out-of-scope), `Persona` (novice, hurried, adversarial, non-native), and `Data Condition` (clean, typo-heavy, conflicting docs, missing context).
  - Assign target quotas per cell so edge cases and refusals are well-represented.

### Step 2: Generate Grounded and Unanswerable Cases
  - For RAG, sample real document chunks (including multi-chunk pairs for synthesis) and generate questions whose answers depend strictly on those chunks.
  - Generate explicit unanswerable/near-miss questions (for example, asking about a feature in v3 when docs only cover v2) to test abstention.

### Step 3: Synthesize Adversarial & Formatting Edge Cases
  - Create indirect prompt-injection samples embedded in mock emails/documents, boundary-length inputs, and ambiguous multi-intent queries.
  - Include expected behavioral invariants (for example, `must_refuse: true`, `must_not_call_tool: delete_user`).

### Step 4: Filter, Deduplicate, and Verify Quality
  - Run semantic deduplication (cosine similarity threshold, e.g., `> 0.88`) to prune near-duplicate synthetic questions.
  - Validate each generated case with an automated critic checking realism, non-triviality, and label consistency.

### Step 5: Human-Spot-Check Before Locking
  - Have a human reviewer inspect a 15% to 20% stratified sample to catch unrealistic phrasing or wrong expected labels.
  - Tag synthetic items clearly (`origin: synthetic`) so they can be tracked separately from real production traces.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Diversity Quota Rule: Cap any single intent or phrasing template at <= 10% of the synthetic dataset.
- Unanswerable Ratio: Include at least 15% to 20% unanswerable or out-of-scope cases in RAG/assistant evals to prevent over-eager guessing.
- Provenance Tagging: Always tag `origin: synthetic` vs. `origin: production` in eval metadata.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Generating 'synthetic questions' that copy exact sentences from the source chunk, making retrieval artificially easy.
- [!] Training or tuning prompts on the exact same synthetic generator style used for evaluation.
- [!] Skipping deduplication and ending up with 40 paraphrases of the same easy question.

### Verification Checklist
- [ ] Scenario taxonomy matrix with per-slice quotas.
- [ ] Grounded + adversarial + unanswerable dataset generator script.
- [ ] Semantic deduplication and quality-critic filter.
- [ ] Versioned JSONL eval file with `origin` tags and human spot-check sign-off.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/llm-synthetic-test-case-generator.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\llm-synthetic-test-case-generator` (Windows) or `~/.gemini/config/plugins/llm-synthetic-test-case-generator` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/llm-synthetic-test-case-generator/` into `.agents/skills/llm-synthetic-test-case-generator` or `.claude/skills/llm-synthetic-test-case-generator`.

### Repository Layout / Cấu trúc tệp
```text
llm-synthetic-test-case-generator/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/llm-synthetic-test-case-generator/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
