import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: $localize`:@@route.library.title:Song library | Band Charts`,
    loadComponent: () => import('./songs/library/song-library').then((m) => m.SongLibrary),
  },
  {
    path: 'songs/:id',
    title: $localize`:@@route.editor.title:Chart editor | Band Charts`,
    loadComponent: () => import('./chart-editor/chart-editor').then((m) => m.ChartEditor),
  },
  {
    path: 'metronome',
    title: $localize`:@@route.metronome.title:Metronome | Band Charts`,
    loadComponent: () => import('./metronome/metronome-page').then((m) => m.MetronomePage),
  },
  { path: '**', redirectTo: '' },
];
