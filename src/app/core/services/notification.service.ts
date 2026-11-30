import { Injectable, signal } from '@angular/core';

export interface AppNotice {
  id: number;
  message: string;
  type: 'success' | 'error';
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notices = signal<AppNotice[]>([]);
  private nextId = 0;

  success(message: string): void {
    this.add(message, 'success');
  }

  error(message: string): void {
    this.add(message, 'error');
  }

  dismiss(id: number): void {
    this.notices.update((notices) =>
      notices.filter((notice) => notice.id !== id),
    );
  }

  private add(message: string, type: AppNotice['type']): void {
    const id = ++this.nextId;
    this.notices.update((notices) => [...notices, { id, message, type }]);
    window.setTimeout(() => this.dismiss(id), 5000);
  }
}
