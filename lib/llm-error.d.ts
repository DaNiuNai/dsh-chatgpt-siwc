import { LlmError, type LlmFailure } from '@deepseek-ai/dsh-llm';
/** Preserve provider codes and retry metadata across the DSH error APIs. */
export declare function fromLlmFailure(failure: LlmFailure): LlmError;
