/**
 * @clude/cloud — End-to-End Test (live Supabase)
 *
 * Tests: SupabaseProvider + CloudSync against the real database.
 * Uses a test wallet to avoid polluting production memories.
 */

import { SupabaseProvider } from '../src/supabase-provider.js';
import { CloudSync, type SyncableMemory } from '../src/sync.js';

const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_KEY || '';
const TEST_WALLET = 'test-cloud-e2e-' + Date.now();
const PROD_WALLET = process.env.OWNER_WALLET || '';

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('Set SUPABASE_URL and SUPABASE_KEY env vars to run cloud tests');
  process.exit(1);
}

let pass = 0, fail = 0;

function assert(cond: boolean, name: string) {
  if (cond) { console.log(`  ✅ ${name}`); pass++; }
  else { console.log(`  ❌ ${name}`); fail++; }
}

async function main() {
  console.log('\n☁️  @clude/cloud — End-to-End Test (live Supabase)\n');

  // ── 1. SupabaseProvider — Read from production ───────────
  console.log('1. SupabaseProvider — read production memories');

  const provider = new SupabaseProvider({
    url: SUPABASE_URL,
    serviceKey: SUPABASE_KEY,
    ownerWallet: PROD_WALLET,
  });

  const count = await provider.count();
  assert(count > 0, `Production memory count: ${count}`);

  const topMemories = await provider.queryByImportance({ limit: 3 });
  assert(topMemories.length === 3, `Got ${topMemories.length} top memories`);
  assert(topMemories[0].importance >= topMemories[1].importance, 'Sorted by importance');

  const seeds = await provider.queryBySource({ source: 'knowledge-seed' });
  assert(seeds.length >= 15, `Knowledge seeds: ${seeds.length} (expect ≥15)`);

  // ── 2. SupabaseProvider — Text search ────────────────────
  console.log('\n2. Text search');

  const textResults = await provider.queryByText({ keywords: ['solana', 'memory'], limit: 5 });
  assert(textResults.length > 0, `Text search found ${textResults.length} results`);

  // ── 3. CloudSync — Pull from production ──────────────────
  console.log('\n3. CloudSync — pull production memories');

  const sync = new CloudSync({
    supabaseUrl: SUPABASE_URL,
    supabaseKey: SUPABASE_KEY,
    wallet: PROD_WALLET,
  });

  const { memories, total } = await sync.pull({ limit: 10, minImportance: 0.8 });
  assert(memories.length > 0, `Pulled ${memories.length} high-importance memories`);
  assert(memories[0].uuid !== undefined, 'Memories have UUIDs');
  assert(memories[0].owner_wallet === PROD_WALLET, 'Owner wallet preserved');
  assert(total > 0, `Total remote: ${total}`);

  // ── 4. CloudSync — Push + Pull roundtrip (test wallet) ───
  console.log('\n4. Push/Pull roundtrip (test wallet)');

  const testSync = new CloudSync({
    supabaseUrl: SUPABASE_URL,
    supabaseKey: SUPABASE_KEY,
    wallet: TEST_WALLET,
  });

  const testMemories: SyncableMemory[] = [
    {
      uuid: `test-${Date.now()}-1`,
      content: 'Cloud sync test memory 1',
      summary: 'Test memory for cloud sync e2e',
      type: 'episodic',
      importance: 0.3,
      tags: ['test'],
      concepts: [],
      source: 'test',
      created_at: new Date().toISOString(),
      access_count: 0,
      decay_factor: 1.0,
      owner_wallet: TEST_WALLET,
    },
    {
      uuid: `test-${Date.now()}-2`,
      content: 'Cloud sync test memory 2',
      summary: 'Another test memory',
      type: 'semantic',
      importance: 0.5,
      tags: ['test'],
      concepts: [],
      source: 'test',
      created_at: new Date().toISOString(),
      access_count: 0,
      decay_factor: 1.0,
      owner_wallet: TEST_WALLET,
    },
  ];

  // Push
  const pushResult = await testSync.push(testMemories);
  assert(pushResult.uploaded === 2, `Pushed ${pushResult.uploaded} memories`);
  assert(pushResult.errors.length === 0, `No push errors`);

  // Pull back
  const { memories: pulled } = await testSync.pull();
  assert(pulled.length === 2, `Pulled back ${pulled.length} memories`);

  // Re-push should skip
  const rePush = await testSync.push(testMemories);
  assert(rePush.skipped === 2, `Re-push skipped ${rePush.skipped} (dedup)`);
  assert(rePush.uploaded === 0, 'No re-uploads');

  // ── 5. CloudSync — Sync status ───────────────────────────
  console.log('\n5. Sync status');

  const status = await testSync.status(2);
  assert(status.local === 2, `Local: ${status.local}`);
  assert(status.cloud === 2, `Cloud: ${status.cloud}`);
  assert(status.synced === true, 'In sync');

  // ── 6. CloudSync — Bidirectional sync ────────────────────
  console.log('\n6. Bidirectional sync');

  const syncResult = await testSync.sync(testMemories);
  assert(syncResult.pushed === 0, 'No new pushes (already synced)');
  assert(syncResult.pulled === 0, 'No new pulls (already synced)');
  assert(syncResult.skipped === 2, 'All skipped (dedup)');

  // ── 7. Cleanup — delete test memories ────────────────────
  console.log('\n7. Cleanup');

  for (const mem of testMemories) {
    await testSync.deleteRemote(mem.uuid);
  }
  const { memories: afterClean } = await testSync.pull();
  assert(afterClean.length === 0, `Cleaned up (${afterClean.length} remaining)`);

  // ── Summary ──────────────────────────────────────────────
  console.log(`\n${'━'.repeat(50)}`);
  console.log(`✅ ${pass} passed / ❌ ${fail} failed / ${pass + fail} total`);
  console.log(`${'━'.repeat(50)}\n`);

  process.exit(fail > 0 ? 1 : 0);
}

main().catch(err => { console.error(err); process.exit(1); });
