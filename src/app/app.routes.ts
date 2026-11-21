import { Routes } from '@angular/router';
import { Home } from './pages/home';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'about', loadComponent: () => import('./pages/about').then((m) => m.About) },
  { path: 'services', loadComponent: () => import('./pages/services').then((m) => m.Services) },
  { path: 'blog', loadComponent: () => import('./pages/blog').then((m) => m.Blog) },
  { path: 'blog/:slug', loadComponent: () => import('./pages/article').then((m) => m.ArticlePage) },
  { path: 'consultations', loadComponent: () => import('./pages/consultations').then((m) => m.Consultations) },
  // Old pages merged into /consultations (direct visits are 301-redirected by public/_redirects).
  { path: 'online', redirectTo: 'consultations' },
  { path: 'contact', redirectTo: 'consultations' },
  { path: 'privacy', loadComponent: () => import('./pages/privacy').then((m) => m.Privacy) },
  { path: '404', loadComponent: () => import('./pages/not-found').then((m) => m.NotFound) },
  { path: '**', loadComponent: () => import('./pages/not-found').then((m) => m.NotFound) },
];
