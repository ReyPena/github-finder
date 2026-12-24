import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'GitHub Finder',
    loadComponent: () => import('./pages/home').then((m) => m.Home),
  },
  {
    path: 'profile/:id',
    title: (route) => `${route.params['id']} - GitHub Finder`,
    loadComponent: () => import('./pages/profile').then((m) => m.Profile),
  },
  {
    path: 'about',
    title: 'About - GitHub Finder',
    loadComponent: () => import('./pages/about').then((m) => m.About),
  },
  { path: '**', redirectTo: '' },
];
