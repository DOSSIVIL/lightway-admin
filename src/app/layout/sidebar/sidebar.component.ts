import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'lw-sidebar',
  styleUrl: './sidebar.component.scss',
  templateUrl: './sidebar.component.html',
})
export class SidebarComponent {
  @Input() mobileOpen = false;
  @Input() collapsed = false;
  @Output() closeSidebar = new EventEmitter<void>();
  @Output() collapseToggle = new EventEmitter<void>();
}
