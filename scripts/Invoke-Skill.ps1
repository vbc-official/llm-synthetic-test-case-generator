<#
.SYNOPSIS
PowerShell runner for standalone skill repository llm-synthetic-test-case-generator.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal', 'Playbook')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/llm-synthetic-test-case-generator'
)

$ErrorActionPreference = 'Stop'
$SkillId = '195'
$SkillSlug = 'llm-synthetic-test-case-generator'
$RepoUrl = 'https://github.com/vbc-official/llm-synthetic-test-case-generator.git'

$RequiredInputs = @(
    @{ Field = 'Domain & Capability Spec'; Detail = 'Supported intents, tools, policy boundaries, and known failure modes.' },
    @{ Field = 'Source Corpus (if RAG)'; Detail = 'Real documents/chunks to anchor factual and unanswerable questions.' },
    @{ Field = 'Scenario Taxonomy'; Detail = 'Dimensions to vary (persona, tone, ambiguity, adversarial injection, boundary inputs).' },
    @{ Field = 'Target Dataset Size'; Detail = 'Desired case count per slice and human review capacity.' }
)
$Checklist = @(
    'Scenario taxonomy matrix with per-slice quotas.',
    'Grounded + adversarial + unanswerable dataset generator script.',
    'Semantic deduplication and quality-critic filter.',
    'Versioned JSONL eval file with `origin` tags and human spot-check sign-off.'
)

$WorkflowSteps = @(
    @{ Step = 'Construct a Combinatorial Scenario Matrix'; Actions = @('Enumerate axes: `Intent` (lookup, compare, troubleshoot, out-of-scope), `Persona` (novice, hurried, adversarial, non-native), and `Data Condition` (clean, typo-heavy, conflicting docs, missing context).', 'Assign target quotas per cell so edge cases and refusals are well-represented.') },
    @{ Step = 'Generate Grounded and Unanswerable Cases'; Actions = @('For RAG, sample real document chunks (including multi-chunk pairs for synthesis) and generate questions whose answers depend strictly on those chunks.', 'Generate explicit unanswerable/near-miss questions (for example, asking about a feature in v3 when docs only cover v2) to test abstention.') },
    @{ Step = 'Synthesize Adversarial & Formatting Edge Cases'; Actions = @('Create indirect prompt-injection samples embedded in mock emails/documents, boundary-length inputs, and ambiguous multi-intent queries.', 'Include expected behavioral invariants (for example, `must_refuse: true`, `must_not_call_tool: delete_user`).') },
    @{ Step = 'Filter, Deduplicate, and Verify Quality'; Actions = @('Run semantic deduplication (cosine similarity threshold, e.g., `> 0.88`) to prune near-duplicate synthetic questions.', 'Validate each generated case with an automated critic checking realism, non-triviality, and label consistency.') },
    @{ Step = 'Human-Spot-Check Before Locking'; Actions = @('Have a human reviewer inspect a 15% to 20% stratified sample to catch unrealistic phrasing or wrong expected labels.', 'Tag synthetic items clearly (`origin: synthetic`) so they can be tracked separately from real production traces.') }
)
$Rules = @(
    'Diversity Quota Rule: Cap any single intent or phrasing template at <= 10% of the synthetic dataset.',
    'Unanswerable Ratio: Include at least 15% to 20% unanswerable or out-of-scope cases in RAG/assistant evals to prevent over-eager guessing.',
    'Provenance Tagging: Always tag `origin: synthetic` vs. `origin: production` in eval metadata.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Generating Adversarial and Edge-Case Synthetic Eval Datasets'
            Category = 'AI, LLM & Agent Engineering'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Playbook' {
        Write-Output "Playbook for $SkillSlug ($SkillId)"
        for ($i = 0; $i -lt $WorkflowSteps.Count; $i++) {
            Write-Output ("{0}. {1}" -f ($i + 1), $WorkflowSteps[$i].Step)
            foreach ($act in $WorkflowSteps[$i].Actions) { Write-Output "   - $act" }
        }
        Write-Output "Rules:"
        foreach ($r in $Rules) { Write-Output "  * $r" }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
