import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NotificationService } from '../../core/services/notification.service';
import { SidebarComponent } from '../sidebar/sidebar.component';
import { TopbarComponent } from '../topbar/topbar.component';

@Component({
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  selector: 'lw-main-layout',
  styleUrl: './main-layout.component.scss',
  templateUrl: './main-layout.component.html',
})
export class MainLayoutComponent {
  protected readonly mobileNavOpen = signal(false);
  protected readonly sidebarCollapsed = signal(
    localStorage.getItem('lightway-sidebar-collapsed') === 'true',
  );
  protected readonly notifications = inject(NotificationService);

  protected toggleMobileNav(): void {
    this.mobileNavOpen.update((open) => !open);
  }

  protected toggleSidebar(): void {
    this.sidebarCollapsed.update((collapsed) => {
      localStorage.setItem('lightway-sidebar-collapsed', String(!collapsed));
      return !collapsed;
    });
  }

  protected closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }
}
