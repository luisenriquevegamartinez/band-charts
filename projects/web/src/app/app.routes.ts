import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    title: $localize`:@@route.library.title:Song library | Band Charts`,
    loadComponent: () => import('./songs/library/song-library').then((m) => m.SongLibrary),
  },
  {
    path: 'songs/:id/view',
    title: $localize`:@@route.viewer.title:Reading mode | Band Charts`,
    loadComponent: () => import('./song-viewer/song-viewer').then((m) => m.SongViewer),
  },
  {
    path: 'songs/:id',
    title: $localize`:@@route.editor.title:Chart editor | Band Charts`,
    loadComponent: () => import('./chart-editor/chart-editor').then((m) => m.ChartEditor),
  },
  {
    path: 'setlists',
    title: $localize`:@@route.setlists.title:Setlists | Band Charts`,
    loadComponent: () => import('./setlists/list/setlist-list').then((m) => m.SetlistList),
  },
  {
    path: 'setlists/:id',
    title: $localize`:@@route.setlist.title:Setlist | Band Charts`,
    loadComponent: () => import('./setlists/detail/setlist-detail').then((m) => m.SetlistDetail),
  },
  {
    path: 'metronome',
    title: $localize`:@@route.metronome.title:Metronome | Band Charts`,
    loadComponent: () => import('./metronome/metronome-page').then((m) => m.MetronomePage),
  },
  { path: '**', redirectTo: '' },
];
