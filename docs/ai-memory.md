# AI Memory

How the coach remembers lasting facts across chats (`packages/core/src/memory.ts`, `packages/core/src/coach.ts`, `packages/core/src/summary.ts`).

## What is stored

Each memory is a normal store document in `@trackio/core/store`:

- **Shape:** `{ kind: "memory", text: string, at: number }`
- **ID:** `memory:<newId()>`
- **Order:** `memoriesOf(docs)` returns all non-deleted memories sorted ascending by `at`.
- **Sync & deletion:** Stored locally first and synced like any other doc; removing a memory writes a tombstone so deletions propagate across devices.

## Creation, updates and pruning

- **Creation:** When the user shares a lasting fact (preference, routine, condition, or goal context) that is not already in their tracked data, the coach emits a `{"type":"remember","text":"..."}` action. It is saved immediately without a confirmation dialog, and an undo action lets the user revert it right away.
- **What is excluded:** Passing moods and facts already captured by today's diary are excluded by the coach system prompt.
- **Updates & pruning:** Memories are not edited or auto-pruned in the store. Instead, the prompt window caps how many are sent (the 30 most recent). Older memories remain stored until the user removes them.

## Prompt inclusion

`summary()` in `packages/core/src/summary.ts` attaches the last 30 memories (`memories.slice(-30).map(({ data }) => data.text)`) to `user_baseline_profile.remembered_from_chats` whenever at least 1 memory exists. The coach system prompt instructs the model to use `remembered_from_chats` as background context.

## Viewing and clearing

Users can inspect and manage memories on both web and mobile in **Profile → Memory** (`MemorySection`):

- View every saved memory in chronological order.
- Delete an individual memory (via its remove button).
- Clear all memories at once (`clearMemory(store)`).
