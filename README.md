# CLUDE SDK

Persistent memory for AI agents. Store, recall, dream, forget.

## Packages

| Package | Description | Install |
|---|---|---|
| [`@clude/brain`](packages/brain) | Memory engine — 7-phase recall, scoring, decay, entity graph | `npm i @clude/brain` |
| [`@clude/cortex`](packages/cortex) | Integration layer — wallet identity, MemoryPacks, Solana proofs, framework adapters | `npm i @clude/cortex` |
| [`@clude/local`](packages/local) | Local-first — SQLite + gte-small, zero config, zero API keys | `npm i @clude/local` |

## Quick Start

### Local (zero config)

```typescript
import { remember, recall } from '@clude/local'

await remember("User prefers dark mode")
const memories = await recall("theme preferences")
// [{ content: "User prefers dark mode", similarity: 0.91 }]
```

### With Brain Engine

```typescript
import { CludeEngine } from '@clude/brain'
import { VoyageEmbeddings } from '@clude/brain/providers/voyage'

const engine = new CludeEngine({
  storage: myProvider,
  embeddings: new VoyageEmbeddings({ apiKey: '...' }),
})

await engine.store({ content: "Important fact", type: "semantic" })
const memories = await engine.recall({ query: "facts" })
```

### OpenAI Integration (3 lines)

```typescript
import { cludeTools, handleCludeTool } from '@clude/cortex/adapters/openai'

// Add to your OpenAI call
const response = await openai.chat.completions.create({
  model: 'gpt-4',
  messages,
  tools: cludeTools,
})
```

## Architecture

```
Your Agent
    │
    ├── @clude/cortex ── OpenAI / LangChain / CrewAI adapters
    │       │
    │       ├── Wallet Identity
    │       ├── MemoryPacks (export/import/sign/merge)
    │       └── Solana on-chain proofs
    │
    └── @clude/brain ── 7-phase recall pipeline
            │
            ├── @clude/local  (SQLite + gte-small)
            └── @clude/cloud  (Supabase + Voyage AI)
```

## The 5 P's

- **Private** — Venice AI inference, no data logging
- **Portable** — Wallet-based identity, signed MemoryPacks
- **Permissionless** — Any agent can store/recall
- **Poly-model** — Works with any LLM
- **Persistent** — Solana on-chain proofs

## Links

- [clude.io](https://clude.io)
- [Documentation](https://clude.io/docs)
- [@cludebot on X](https://x.com/cludebot)

## License

MIT
