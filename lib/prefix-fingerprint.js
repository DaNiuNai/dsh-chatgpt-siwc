/**
 * Permanent prefix-cache instrument. Fingerprints the cache-relevant prefix
 * of every Responses request — instructions, tool bytes, and each input item
 * in wire order — and pairs it with the provider's reported cached_tokens. On
 * a miss the first differing field versus the previous request in the same
 * session is one diff away. This is a diagnostic side-channel: it never alters
 * the wire body or the emitted StreamChunks.
 *
 * Provider-layer pure: no harness imports (M1 boundary). Digests are short
 * sha256 hashes of canonical JSON, stable across turns of one session.
 *
 * @module dsh-chatgpt-siwc/prefix-fingerprint
 */
import { createHash } from 'node:crypto';
/** Short stable digest of a canonical JSON value (16 hex chars). */
function digest(value) {
    return createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);
}
/** Fingerprint the prefix fields that determine prompt-cache reuse. */
export function fingerprintRequest(body) {
    return {
        instructions: body.instructions !== undefined ? digest(body.instructions) : null,
        tools: body.tools !== undefined ? digest(body.tools) : null,
        input: body.input.map(item => digest(item)),
    };
}
/**
 * Walk instructions, tools, then input items in order and return the first
 * differing field. A purely appended tail (shared leading prefix identical)
 * yields null — the cacheable prefix is intact, which is the append-only case
 * the cache discipline relies on.
 */
export function firstPrefixDiff(prev, next) {
    if (prev.instructions !== next.instructions) {
        return { field: 'instructions', previous: prev.instructions, current: next.instructions };
    }
    if (prev.tools !== next.tools) {
        return { field: 'tools', previous: prev.tools, current: next.tools };
    }
    const shared = Math.min(prev.input.length, next.input.length);
    for (let i = 0; i < shared; i++) {
        if (prev.input[i] !== next.input[i]) {
            return { field: 'input', index: i, previous: prev.input[i] ?? null, current: next.input[i] ?? null };
        }
    }
    if (next.input.length < prev.input.length) {
        return { field: 'input', index: shared, previous: prev.input[shared], current: null };
    }
    return null;
}
/**
 * Compare consecutive calls for the same account, model and session.
 * Requests without a session key are not tracked.
 */
export class PrefixCacheTracker {
    last = new Map();
    observe(body, usage, scope) {
        const fingerprint = fingerprintRequest(body);
        const key = body.prompt_cache_key === undefined ? undefined : digest([scope, body.model, body.prompt_cache_key]);
        const previous = key !== undefined ? this.last.get(key) : undefined;
        const previousInputTokens = previous?.inputTokens ?? null;
        const inputTokens = usage?.input_tokens ?? null;
        const cached = usage?.input_tokens_details?.cached_tokens;
        const first = body.input[0];
        if (key !== undefined)
            this.last.set(key, { fingerprint, inputTokens });
        return {
            promptCacheKey: key,
            instructionsPlacement: body.instructions !== undefined ? 'instructions'
                : first?.type === 'message' && first.role === 'developer' ? 'developer' : 'none',
            fingerprint,
            firstDiff: previous ? firstPrefixDiff(previous.fingerprint, fingerprint) : null,
            cachedTokens: cached ?? 0,
            inputTokens: inputTokens ?? 0,
            previousInputTokens,
            cacheGap: previousInputTokens !== null && cached !== undefined ? previousInputTokens - cached : null,
            previousInputReuseRate: previousInputTokens && cached !== undefined ? cached / previousInputTokens : null,
            cacheWriteTokens: usage?.input_tokens_details?.cache_write_tokens ?? null,
        };
    }
}
//# sourceMappingURL=prefix-fingerprint.js.map