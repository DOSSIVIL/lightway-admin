import { DatePipe, DOCUMENT } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ChartData, ChartOptions } from 'chart.js';
import { BaseChartDirective } from 'ng2-charts';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../../core/http/api-error';
import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeService } from '../../../../core/services/theme.service';
import type { RegistrationPeriod } from '../../../users/models/users.model';
import { DashboardApi } from '../../data-access/dashboard.api';
import { DashboardFacade } from '../../state/dashboard.facade';

@Component({
  imports: [BaseChartDirective, DatePipe, RouterLink],
  selector: 'lw-dashboard',
  styleUrl: './dashboard.scss',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit {
  private readonly document = inject(DOCUMENT);
  private readonly dashboardApi = inject(DashboardApi);
  private readonly theme = inject(ThemeService);
  protected readonly vm = inject(DashboardFacade);
  protected readonly auth = inject(AuthService);
  protected readonly exporting = signal(false);
  protected readonly exportError = signal('');
  protected readonly date = new Date();
  protected readonly formattedDate = new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    year: 'numeric',
  }).format(this.date);
  protected readonly statusChartData = computed<ChartData<'doughnut', number[], string>>(
    () => {
      const overview = this.vm.overview();
      this.theme.theme();
      const surface = this.cssVariable('--surface');
      return {
        labels: ['Actifs', 'En attente', 'Suspendus'],
        datasets: [
          {
            backgroundColor: [
              this.cssVariable('--chart-active'),
              this.cssVariable('--chart-pending'),
              this.cssVariable('--chart-suspended'),
            ],
            borderColor: surface,
            borderWidth: 3,
            data: [
              overview?.activeUsers ?? 0,
              overview?.pendingUsers ?? 0,
              overview?.suspendedUsers ?? 0,
            ],
            hoverOffset: 5,
          },
        ],
      };
    },
  );
  protected readonly statusChartOptions = computed<ChartOptions<'doughnut'>>(() => {
    this.theme.theme();
    return {
      cutout: '76%',
      maintainAspectRatio: false,
      responsive: true,
      animation: { duration: 220 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: this.cssVariable('--chart-tooltip-bg'),
          bodyColor: this.cssVariable('--chart-tooltip-text'),
          padding: 10,
          titleColor: this.cssVariable('--chart-tooltip-text'),
          callbacks: {
            label: (context) => ` ${context.label}: ${context.formattedValue}`,
          },
        },
      },
    };
  });
  protected readonly registrationChartData = computed<
    ChartData<'line', number[], string>
  >(() => {
    this.theme.theme();
    const period = this.vm.registrationPeriod();
    const stats = this.vm.registrationStats();
    const trendColor = this.cssVariable('--chart-trend');
    return {
      labels: stats.map(({ period: date }) =>
        this.formatRegistrationLabel(date, period),
      ),
      datasets: [
        {
          backgroundColor: this.cssVariable('--chart-trend-fill'),
          borderColor: trendColor,
          borderWidth: 2,
          data: stats.map(({ count }) => count),
          fill: true,
          label: 'Nouveaux comptes',
          pointBackgroundColor: trendColor,
          pointHoverRadius: 5,
          pointRadius: 3,
          tension: 0.35,
        },
      ],
    };
  });
  protected readonly hasRegistrationData = computed(() =>
    this.vm.registrationStats().some(({ count }) => count > 0),
  );
  protected readonly registrationChartOptions = computed<ChartOptions<'line'>>(
    () => {
      this.theme.theme();
      const muted = this.cssVariable('--text-muted');
      return {
        animation: { duration: 220 },
        maintainAspectRatio: false,
        responsive: true,
        interaction: { intersect: false, mode: 'index' },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: this.cssVariable('--chart-tooltip-bg'),
            bodyColor: this.cssVariable('--chart-tooltip-text'),
            padding: 10,
            titleColor: this.cssVariable('--chart-tooltip-text'),
            callbacks: {
              label: (context) =>
                ` ${context.dataset.label}: ${context.formattedValue}`,
            },
          },
        },
        scales: {
          x: {
            border: { display: false },
            grid: { display: false },
            ticks: { color: muted, maxRotation: 0, maxTicksLimit: 7 },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: this.cssVariable('--chart-grid') },
            ticks: { color: muted, precision: 0 },
          },
        },
      };
    },
  );

  protected get administratorName(): string {
    const email = this.auth.session()?.email ?? '';
    const name = email.split('@')[0]?.replace(/[._-]+/g, ' ').trim();
    return name
      ? name.replace(/\b\w/g, (letter) => letter.toLocaleUpperCase())
      : 'Administrateur';
  }

  ngOnInit(): void {
    void this.vm.load();
    void this.vm.loadRegistrationStats();
  }

  protected changeRegistrationPeriod(event: Event): void {
    if (!(event.target instanceof HTMLSelectElement)) {
      return;
    }

    const period = event.target.value;
    if (period === 'day' || period === 'week' || period === 'month') {
      void this.vm.loadRegistrationStats(period);
    }
  }

  protected async exportRegistrationData(): Promise<void> {
    const period = this.vm.registrationPeriod();
    this.exporting.set(true);
    this.exportError.set('');

    try {
      const file = await firstValueFrom(
        this.dashboardApi.exportRegistrationWorkbook(period),
      );
      const view = this.document.defaultView;
      if (!view) {
        throw new Error('Le téléchargement nécessite un navigateur.');
      }

      const url = view.URL.createObjectURL(file);
      const link = this.document.createElement('a');
      link.href = url;
      link.download = `lightway-utilisateurs-${period}-${new Date().toISOString().slice(0, 10)}.xlsx`;
      link.hidden = true;
      this.document.body.append(link);
      link.click();
      link.remove();
      view.setTimeout(() => view.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      this.exportError.set(
        getApiErrorMessage(
          error,
          'Impossible de générer le fichier Excel. Vérifiez vos droits et réessayez.',
        ),
      );
    } finally {
      this.exporting.set(false);
    }
  }

  private formatRegistrationLabel(
    period: string,
    interval: RegistrationPeriod,
  ): string {
    const date = new Date(`${period}T00:00:00`);
    if (Number.isNaN(date.getTime())) {
      return period;
    }

    const options: Intl.DateTimeFormatOptions =
      interval === 'month'
        ? { month: 'short', year: '2-digit' }
        : interval === 'week'
          ? { day: '2-digit', month: 'short', year: '2-digit' }
          : { day: '2-digit', month: 'short' };
    const label = new Intl.DateTimeFormat('fr-FR', options).format(date);
    return interval === 'week' ? `Sem. ${label}` : label;
  }

  private cssVariable(name: string): string {
    const view = this.document.defaultView;
    return view
      ? view.getComputedStyle(this.document.documentElement).getPropertyValue(name).trim()
      : '';
  }
}
