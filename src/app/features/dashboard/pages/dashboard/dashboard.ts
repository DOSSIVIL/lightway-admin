import { DatePipe } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { DashboardFacade } from '../../state/dashboard.facade';

@Component({
  imports: [DatePipe, RouterLink],
  selector: 'lw-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  protected readonly vm = inject(DashboardFacade);
  protected readonly auth = inject(AuthService);
  protected readonly date = new Date();

  protected get administratorName(): string {
    const email = this.auth.session()?.email ?? '';
    const name = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
    return name
      ? name.replace(/\b\w/g, (letter) => letter.toLocaleUpperCase())
      : 'Administrateur';
  }

  ngOnInit(): void {
    void this.vm.load();
  }
}
