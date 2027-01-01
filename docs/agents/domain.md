# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`source/GLOSSARY.md`**: this repo's single-context glossary for screen labels, code concepts, and avoided synonyms (`Length (L)`, `Width (W)`, `Height (H)`, `Piece`, `Own item`, `Layout`, `Idea`, `Way`). (Also check `GLOSSARY.md` at the repo root if one is ever added.)
- **`docs/adr/`**: read ADRs that touch the area you're about to work in.

If `docs/adr/` doesn't exist yet, **proceed silently**. Don't flag its absence; don't suggest creating it upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates ADRs lazily when decisions actually get resolved.

## File structure

Single-context repo:

```
/
├── source/
│   ├── GLOSSARY.md
│   └── src/
└── docs/
    └── adr/
        └── 0001-example-decision.md
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `source/GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0001 (<short title>), but worth reopening because…_
