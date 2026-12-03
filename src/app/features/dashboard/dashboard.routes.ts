import {
  ArcElement,
  CategoryScale,
  DoughnutController,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import { provideCharts } from 'ng2-charts';
import type { Routes } from '@angular/router';

export const dashboardRoutes: Routes = [
  {
    path: '',
    providers: [
      provideCharts({
        registerables: [
          ArcElement,
          CategoryScale,
          DoughnutController,
          Filler,
          LineController,
          LineElement,
          LinearScale,
          PointElement,
          Tooltip,
        ],
      }),
    ],
    loadComponent: () =>
      import('./pages/dashboard/dashboard').then((module) => module.Dashboard),
  },
];