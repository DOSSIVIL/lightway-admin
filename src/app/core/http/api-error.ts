import { HttpErrorResponse } from '@angular/common/http';

export function getApiErrorMessage(
  error: unknown,
  fallback = 'Une erreur est survenue. Veuillez réessayer.',
): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : fallback;
  }

  const message: unknown = error.error?.message;
  if (Array.isArray(message)) {
    return message.filter((item): item is string => typeof item === 'string').join(
      ' ',
    );
  }
  if (typeof message === 'string') {
    return message;
  }
  if (error.status === 0) {
    return 'Impossible de joindre le serveur. Vérifiez que le backend est démarré.';
  }
  return fallback;
}
