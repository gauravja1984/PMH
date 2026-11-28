import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Foundation overview · PMH', loadComponent: () => import('./pages/overview.page').then((m) => m.OverviewPage) },
  { path: 'architecture', title: 'Architecture · PMH', loadComponent: () => import('./pages/architecture.page').then((m) => m.ArchitecturePage) },
  { path: 'documentation', title: 'Documentation · PMH', loadComponent: () => import('./pages/documentation.page').then((m) => m.DocumentationPage) },
  { path: 'documentation/:name', title: 'Documentation · PMH', loadComponent: () => import('./pages/documentation.page').then((m) => m.DocumentationPage) },
  { path: 'roadmap', title: 'Roadmap · PMH', loadComponent: () => import('./pages/roadmap.page').then((m) => m.RoadmapPage) },
  { path: 'security', title: 'Security · PMH', loadComponent: () => import('./pages/security.page').then((m) => m.SecurityPage) },
  { path: 'design-system', title: 'Design system · PMH', loadComponent: () => import('./pages/design-system.page').then((m) => m.DesignSystemPage) },
  { path: '**', title: 'Not found · PMH', loadComponent: () => import('./pages/not-found.page').then((m) => m.NotFoundPage) },
];
