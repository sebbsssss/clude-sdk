# @clude/cloud

Supabase storage provider + cloud sync for CLUDE.

## Quick Start

```typescript
import { CludeEngine } from '@clude/brain'
import { SupabaseProvider, CloudSync } from '@clude/cloud'
import { VoyageEmbeddings } from '@clude/brain/providers/voyage'

// Cloud-backed engine
const engine = new CludeEngine({
  storage: new SupabaseProvider({
    url: 'https://your-project.supabase.co',
    serviceKey: 'your-service-key',
    ownerWallet: '5vK6WRCq...',
  }),
  embeddings: new VoyageEmbeddings({ apiKey: 'pa-...' }),
})

await engine.store({ content: "Important fact", type: "semantic" })
const memories = await engine.recall({ query: "facts" })
```

## Cloud Sync

Sync memories between local SQLite and cloud Supabase:

```typescript
import { CloudSync } from '@clude/cloud'

const sync = new CloudSync({
  supabaseUrl: 'https://your-project.supabase.co',
  supabaseKey: 'your-key',
  wallet: '5vK6WRCq...',
})

// Push local → cloud
await sync.push(localMemories)

// Pull cloud → local
const { memories } = await sync.pull()

// Bidirectional sync (push + pull, dedup by UUID)
const result = await sync.sync(localMemories)
// { pushed: 5, pulled: 3, skipped: 12 }

// Check sync status
const status = await sync.status(localCount)
// { local: 20, cloud: 20, synced: true }
```

## Features

- **SupabaseProvider**: Full StorageProvider implementation for @clude/brain
  - Vector search via `match_memories` RPC
  - Fragment-level search via `match_memory_fragments` RPC  
  - Memory links with bond-typed graph traversal
  - Batch decay, access tracking, importance boosting
  - Owner wallet scoping (multi-tenant)

- **CloudSync**: Push/pull/sync MemoryPacks
  - UUID-based deduplication (conflict-free)
  - Bidirectional sync
  - Optional embedding on push
  - Sync status checking

## License

MIT
