---
name: llm-synthetic-test-case-generator
description: >-
  Use when: Launching a new AI feature with little or no historical production traffic to test against. Generates diverse, grounded, and adversarial synthetic evaluation datasets using taxonomy-guided combinatorial sampling, persona variation, and quality-filtering gates. Produces: Scenario taxonomy matrix with per-slice quotas. | Kích hoạt khi cần: Sinh tập dữ liệu đánh giá tổng hợp đối kháng và trường hợp biên - Tạo tập dữ liệu đánh giá tổng hợp đa dạng, bám thực tế và mang tính đối kháng bằng lấy mẫu tổ hợp theo phân loại, biến thể nhân vật và cổng lọc chất lượng..
---

# Generating Adversarial and Edge-Case Synthetic Eval Datasets (Sinh tập dữ liệu đánh giá tổng hợp đối kháng và trường hợp biên)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** AI, LLM & Agent Engineering | **Repository:** `vbc-official/llm-synthetic-test-case-generator`
> **VI Summary:** Tạo tập dữ liệu đánh giá tổng hợp đa dạng, bám thực tế và mang tính đối kháng bằng lấy mẫu tổ hợp theo phân loại, biến thể nhân vật và cổng lọc chất lượng.

## 1. When to Use / Khi nào kích hoạt
- Launching a new AI feature with little or no historical production traffic to test against.
- Expanding thin eval coverage on rare edge cases, prompt injections, multi-language typos, or unanswerable queries.
- Stress-testing RAG and tool-calling agents before public release.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Never prompt an LLM with 'generate 100 test cases' unguided; that produces repetitive, overly clean, easy examples.
- Drive diversity systematically using an explicit scenario matrix (intent x user persona x difficulty x failure mode).
- Ground synthetic RAG questions in actual corpus documents and verify answerability before adding them to the dataset.
- Filter and deduplicate generated cases so every item tests a distinct, realistic behavior.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Domain & Capability Spec** | Supported intents, tools, policy boundaries, and known failure modes. |
| **Source Corpus (if RAG)** | Real documents/chunks to anchor factual and unanswerable questions. |
| **Scenario Taxonomy** | Dimensions to vary (persona, tone, ambiguity, adversarial injection, boundary inputs). |
| **Target Dataset Size** | Desired case count per slice and human review capacity. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Diversity Quota Rule: Cap any single intent or phrasing template at <= 10% of the synthetic dataset.
- Unanswerable Ratio: Include at least 15% to 20% unanswerable or out-of-scope cases in RAG/assistant evals to prevent over-eager guessing.
- Provenance Tagging: Always tag `origin: synthetic` vs. `origin: production` in eval metadata.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Generating 'synthetic questions' that copy exact sentences from the source chunk, making retrieval artificially easy.
- [!] Training or tuning prompts on the exact same synthetic generator style used for evaluation.
- [!] Skipping deduplication and ending up with 40 paraphrases of the same easy question.

### Verification Checklist
- [ ] Scenario taxonomy matrix with per-slice quotas.
- [ ] Grounded + adversarial + unanswerable dataset generator script.
- [ ] Semantic deduplication and quality-critic filter.
- [ ] Versioned JSONL eval file with `origin` tags and human spot-check sign-off.
