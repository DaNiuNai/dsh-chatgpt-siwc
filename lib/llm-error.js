import { LlmError } from '@deepseek-ai/dsh-llm';
/** Preserve provider codes and retry metadata across the DSH error APIs. */
export function fromLlmFailure(failure) {
    if (typeof LlmError.fromFailure === 'function')
        return LlmError.fromFailure(failure);
    // DSH 0.2.2-rc.1 accepts any provider code directly in its constructor.
    const { message, code, ...facts } = failure;
    return new LlmError(message, code, facts);
}
//# sourceMappingURL=llm-error.js.map