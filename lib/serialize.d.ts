/**
 * DSH -> SIWC request mapper (lane8 §5, migration step M4).
 *
 * `serializeRequest` keeps its exported contract: it turns a harness
 * `GenerateOptions` into the portable `SiwcRequest` IR and renders it through
 * the core wire builder (`siwc-core/core/wire/request`). The plan-usage contract —
 * `store:false`, `stream:true`, system prompts as `instructions` or developer items
 * (never `role:"system"` input items), function tools only, no refused fields —
 * is enforced by the builder; this layer rethrows the builder's `SiwcError` as
 * the host's `LlmError` with the identical code and message.
 *
 * Attachments: a surface image in a USER message is carried as `input_image`
 * (a `data:` URL of the request version the adapter read from the host's
 * attachment service) when — and only when — the adapter passes `images`,
 * which it does only for a model whose catalog row discloses image input. The
 * image is preceded by the host's own handle text (`requestImageHandleText`), so
 * the model can name the attachment. Everything else keeps the text projection:
 * every image on a text-only route (`textOnlyImageText`), an offloaded image on
 * an image route (`offloadedImageText`), every file (`fileHandleText`), and any
 * attachment nested in a tool result, because a function output is a string on
 * this route. The projection lives in the mapper's complete block walk so it
 * also enters tool-result content, which `projectImagesForTextModel` does not
 * walk. With `images` absent the wire bytes are exactly the pre-image-input
 * bytes for the selected placement. Images only ever ride in user input items.
 * The portable builder still refuses a bare image reference.
 *
 * Prompt caching (0.2.1-rc.5):
 * - `prompt_cache_key` = the harness session id (hashed when longer than
 *   64 chars), stable across every turn of one session.
 * - The adapter mirrors this value in the `session-id` request header as a
 *   cache-affinity hint. Cache-hit effectiveness remains route-dependent.
 * - Only LEADING system messages join the reusable prompt. A later system
 *   message (DSH sends one when the prompt changes, because the adapter
 *   declares `systemPromptUpdate: 'in-history'`) becomes a developer item
 *   in place, so the cached prefix above it survives.
 *
 * Reasoning replay: with `store: false` there is no server-side state, so
 * the request asks for `reasoning.encrypted_content` and the adapter keeps
 * each completed reasoning item in the message's ReplayEnvelope. Replay
 * only happens when the envelope's key matches this account + model.
 *
 * @module dsh-chatgpt-siwc/serialize
 */
import type { GenerateOptions, ModelModality } from '@deepseek-ai/dsh-llm';
import type { InstructionsPlacement } from '#siwc-lib/constants';
import type { ResponsesRequest } from '#siwc-lib/core/wire/request';
import type { PreparedImage } from './images.ts';
export { EFFORT_MAP, promptCacheKey, replayKey } from '#siwc-lib/core/wire/request';
export type { ResponsesInputItem, ResponsesRequest } from '#siwc-lib/core/wire/request';
/** Adapter-private replay data for one response (see ReplayEnvelope). */
export interface SiwcReplayResponse {
    v: 1;
    key: string;
}
/** One per emitted block: a reasoning block's native item, or null. */
export type SiwcReplayBlock = {
    encrypted_content: string;
    summary: {
        type: 'summary_text';
        text: string;
    }[];
} | null;
/**
 * The input modalities a serialized request can carry. Images ride as
 * `input_image` data URLs in user messages when the adapter resolved their
 * bytes; the adapter's modality declaration is the catalog's advertised set
 * intersected with this one, so only a model that discloses image input is
 * ever declared image-capable. Files are never carried (handle text only).
 */
export declare const SERIALIZABLE_INPUT_MODALITIES: readonly ModelModality[];
/** Image request versions keyed by attachment id, prepared by the adapter for an image-capable model. */
export type SerializeImages = ReadonlyMap<string, PreparedImage>;
/**
 * Build one Responses request from a harness request.
 * @param options - the harness request.
 * @param defaults - adapter defaults (reasoning effort when the request names none;
 *   `images` only for an image-capable model — absent, every image is text-projected).
 * @returns the wire body; forbidden fields are absent by construction.
 */
export declare function serializeRequest(options: GenerateOptions, defaults?: {
    reasoningEffort?: string;
    reasoningSummary?: boolean;
    replayKey?: string;
    serviceTier?: 'default' | 'priority';
    images?: SerializeImages;
    instructionsPlacement?: InstructionsPlacement;
}): ResponsesRequest;
