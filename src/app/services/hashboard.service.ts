import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { COLOR_OPTIONS, StickyNote } from '../models/note.model';

export const STORAGE_KEY = 'ocean_hashboard_v4';
export const THEME_KEY = 'ocean_hashboard_theme';

@Injectable({
  providedIn: 'root',
})
export class HashboardService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly colorOptions = COLOR_OPTIONS;
  readonly notes = signal<StickyNote[]>([]);
  readonly deletingIds = signal<ReadonlySet<string>>(new Set());
  readonly selectedColorClass = signal<string>(COLOR_OPTIONS[0].class);
  readonly activeNoteId = signal<string | null>(null);
  readonly isDark = signal<boolean>(false);

  readonly toastMessage = signal<string>('Action Successful');
  readonly toastOpacity = signal<number>(0);
  readonly toastBottom = signal<string | null>(null);

  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  private deleteTimers = new Map<string, ReturnType<typeof setTimeout>>();

  constructor() {
    this.destroyRef.onDestroy(() => {
      if (this.toastTimer !== null) {
        clearTimeout(this.toastTimer);
      }
      for (const timer of this.deleteTimers.values()) {
        clearTimeout(timer);
      }
      this.deleteTimers.clear();
    });
  }

  init(): void {
    this.initApp();
    this.initTheme();
  }

  initTheme(): void {
    const win = this.document.defaultView;
    const savedTheme = win?.localStorage.getItem(THEME_KEY) ?? null;
    const prefersDark =
      typeof win?.matchMedia === 'function' &&
      win.matchMedia('(prefers-color-scheme: dark)').matches;

    if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
      this.enableDark(true);
    } else {
      this.enableDark(false);
    }
  }

  enableDark(dark: boolean): void {
    this.isDark.set(dark);
    const body = this.document.body;
    const win = this.document.defaultView;

    if (dark) {
      body.classList.add('dark');
      win?.localStorage.setItem(THEME_KEY, 'dark');
    } else {
      body.classList.remove('dark');
      win?.localStorage.setItem(THEME_KEY, 'light');
    }
  }

  toggleTheme(): void {
    this.enableDark(!this.isDark());
  }

  selectColor(colorClass: string): void {
    this.selectedColorClass.set(colorClass);
  }

  initApp(): void {
    const win = this.document.defaultView;
    if (!win) {
      return;
    }

    const hash = win.location.hash;
    if (hash && hash.startsWith('#board=')) {
      try {
        const base64 = hash.substring(7);
        const json = this.decodeBase64Utf8(base64);
        const parsed = JSON.parse(json) as StickyNote[];
        this.notes.set(Array.isArray(parsed) ? parsed : []);
        this.saveNotes();
        this.showToast('Shared board loaded! 🚀');
        win.history.pushState('', this.document.title, win.location.pathname);
      } catch {
        this.showToast('Error loading shared board ❌');
      }
    } else {
      const local = win.localStorage.getItem(STORAGE_KEY);
      if (local) {
        try {
          const parsed = JSON.parse(local) as StickyNote[];
          this.notes.set(Array.isArray(parsed) ? parsed : []);
        } catch {
          this.notes.set([]);
        }
      }
    }
  }

  addNote(): void {
    const win = this.document.defaultView;
    const scrollTop = win?.scrollY ?? 0;
    const scrollLeft = win?.scrollX ?? 0;
    const winHeight = win?.innerHeight ?? 768;
    const winWidth = win?.innerWidth ?? 1024;
    const rot = Math.random() * 4 - 2;

    let id = Date.now().toString();
    const existingIds = new Set(this.notes().map((n) => n.id));
    let suffix = 1;
    while (existingIds.has(id)) {
      id = `${Date.now()}-${suffix++}`;
    }

    const noteWidth = 250;
    const noteHeight = 250;
    const rawX = scrollLeft + winWidth / 2 - noteWidth / 2 + (Math.random() * 40 - 20);
    const minX = scrollLeft + 12;
    const maxX = Math.max(minX, scrollLeft + winWidth - noteWidth - 12);
    const rawY = scrollTop + winHeight / 2 - noteHeight / 2 + (Math.random() * 40 - 20);
    const minY = scrollTop + (winWidth < 640 ? 128 : 112);
    const maxY = Math.max(minY, scrollTop + winHeight - noteHeight - 72);

    const newNote: StickyNote = {
      id,
      text: '',
      x: Math.min(Math.max(rawX, minX), maxX),
      y: Math.min(Math.max(rawY, minY), maxY),
      w: noteWidth,
      h: noteHeight,
      color: this.selectedColorClass(),
      rot,
      zIndex: 1,
    };

    this.notes.update((current) => [...current, newNote]);
    this.saveNotes();
  }

  deleteNote(id: string): void {
    if (this.deletingIds().has(id)) {
      return;
    }

    this.deletingIds.update((set) => {
      const next = new Set(set);
      next.add(id);
      return next;
    });
    this.saveNotes();

    const timer = setTimeout(() => {
      this.deleteTimers.delete(id);
      this.notes.update((current) => current.filter((n) => n.id !== id));
      this.deletingIds.update((set) => {
        const next = new Set(set);
        next.delete(id);
        return next;
      });
    }, 200);
    this.deleteTimers.set(id, timer);
  }

  updateNote(id: string, updates: Partial<StickyNote>, persist = true): void {
    let changed = false;
    this.notes.update((current) =>
      current.map((note) => {
        if (note.id !== id) {
          return note;
        }
        changed = true;
        return { ...note, ...updates };
      }),
    );

    if (changed && persist) {
      this.saveNotes();
    }
  }

  bringToFront(id: string): void {
    this.activeNoteId.set(id);
    const activeNotes = this.getActiveNotes();
    const currentMax = Math.max(...activeNotes.map((n) => n.zIndex || 1), 0);
    const newZ = Math.min(currentMax + 1, 9998);
    this.updateNote(id, { zIndex: newZ }, true);
  }

  cycleNoteColor(id: string): void {
    const note = this.notes().find((n) => n.id === id);
    if (!note) {
      return;
    }
    const currIdx = this.colorOptions.findIndex((c) => c.class === note.color);
    const nextIdx = (currIdx + 1) % this.colorOptions.length;
    const nextColor = this.colorOptions[nextIdx].class;
    this.updateNote(id, { color: nextColor }, true);
  }

  shareBoard(): Promise<void> {
    const win = this.document.defaultView;
    if (!win) {
      return Promise.resolve();
    }

    const json = JSON.stringify(this.getActiveNotes());
    const base64 = this.encodeBase64Utf8(json);
    const url = `${win.location.origin}${win.location.pathname}#board=${base64}`;

    if (win.navigator?.clipboard?.writeText) {
      return win.navigator.clipboard
        .writeText(url)
        .then(() => {
          this.showToast('Share link copied! 🔗');
          win.history.pushState(null, '', `#board=${base64}`);
        })
        .catch(() => {
          win.prompt('Copy this link:', url);
        });
    }

    win.prompt('Copy this link:', url);
    return Promise.resolve();
  }

  clearBoard(): void {
    const win = this.document.defaultView;
    if (!win) {
      return;
    }

    if (win.confirm('Are you sure you want to clear the board?')) {
      for (const timer of this.deleteTimers.values()) {
        clearTimeout(timer);
      }
      this.deleteTimers.clear();
      this.deletingIds.set(new Set());
      this.activeNoteId.set(null);
      this.notes.set([]);
      this.saveNotes();
      win.history.pushState('', this.document.title, win.location.pathname);
    }
  }

  showToast(msg: string): void {
    if (this.toastTimer !== null) {
      clearTimeout(this.toastTimer);
    }

    this.toastMessage.set(msg);
    this.toastOpacity.set(1);
    this.toastBottom.set('80px');

    this.toastTimer = setTimeout(() => {
      this.toastOpacity.set(0);
      this.toastBottom.set('24px');
      this.toastTimer = null;
    }, 3000);
  }

  saveNotes(): void {
    const win = this.document.defaultView;
    win?.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.getActiveNotes()));
  }

  private getActiveNotes(): StickyNote[] {
    const deleting = this.deletingIds();
    if (deleting.size === 0) {
      return this.notes();
    }
    return this.notes().filter((n) => !deleting.has(n.id));
  }

  private encodeBase64Utf8(value: string): string {
    const bytes = new TextEncoder().encode(value);
    let binary = '';
    for (const byte of bytes) {
      binary += String.fromCharCode(byte);
    }
    return btoa(binary);
  }

  private decodeBase64Utf8(base64: string): string {
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
}
