import { Component, computed, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { currentRoleOf, roleChange } from '../../models/role-change';
import type { RoleRecord, UserRecord } from '../../models/users.model';

/** Fenêtre « Modifier le rôle d'un compte » (maquette Figma « modifier un role »). */
@Component({
  imports: [FormsModule],
  selector: 'lw-role-change-dialog',
  styleUrl: './role-change-dialog.scss',
  templateUrl: './role-change-dialog.html',
})
export class RoleChangeDialog {
  readonly user = input.required<UserRecord>();
  readonly roles = input.required<readonly RoleRecord[]>();
  readonly saving = input(false);
  readonly confirmed = output<{ from: RoleRecord | undefined; to: RoleRecord }>();
  readonly closed = output<void>();

  protected readonly nextCode = signal('');
  protected readonly current = computed(() => currentRoleOf(this.user(), this.roles()));
  protected readonly next = computed(() => this.roles().find(r => r.code === this.nextCode()));
  protected readonly change = computed(() => roleChange(this.current(), this.next()));
  protected readonly choices = computed(() =>
    [...this.roles()].filter(r => r.code !== this.current()?.code).sort((a, b) => b.level - a.level),
  );
  protected readonly initials = computed(() =>
    this.user().name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join(''),
  );

  protected confirm(): void {
    const to = this.next();
    if (to && !this.saving()) this.confirmed.emit({ from: this.current(), to });
  }
}
