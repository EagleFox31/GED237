// frontend/services/http/abort.ts
//
// Requête annulée par l'appelant (AbortController.abort()) : ce n'est pas une erreur à montrer.
// Un dépassement de délai (AbortSignal.timeout) lève une DOMException « TimeoutError » : il reste
// traité comme une erreur réseau.

export const isAbortError = (err: unknown): err is DOMException =>
    err instanceof DOMException && err.name === 'AbortError';
