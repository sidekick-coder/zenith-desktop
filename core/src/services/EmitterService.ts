export type EmitterListener = (...args: unknown[]) => void;

export default interface EmitterService {
    on(event: string, listener: EmitterListener): () => void;
    emit(event: string, ...args: unknown[]): void;
}
