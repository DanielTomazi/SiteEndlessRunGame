import { Routes } from '@angular/router';
import { HomePage } from './features/home/home.page';

export const routes: Routes = [
  { path: '', component: HomePage, title: 'Pumpkin Run' },
  {
    path: 'admin',
    loadComponent: () => import('./features/admin/admin.page').then((m) => m.AdminPage),
    title: 'Administração | Pumpkin Run',
  },
  { path: '**', redirectTo: '' },
];
