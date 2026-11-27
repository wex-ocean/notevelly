import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';
import { STORAGE_KEY, THEME_KEY } from './services/hashboard.service';

describe('App (HashBoard)', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.body.classList.remove('dark');
    window.history.replaceState('', '', '/');

    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.classList.remove('dark');
    window.history.replaceState('', '', '/');
  });

  it('should create the app and render navbar, board, toast, and footer', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent).toContain('Notevelly');
    expect(el.querySelector('h1')?.textContent).not.toContain('📝');
    expect(el.querySelector('#brand-logo')?.tagName.toLowerCase()).toBe('svg');
    expect(el.querySelector('#brand-logo')?.getAttribute('viewBox')).toBe('0 0 32 32');
    expect(el.querySelector('#add-btn')?.textContent).toContain('Note');
    expect(el.querySelector('#share-btn')?.textContent).toContain('Share');
    expect(el.querySelectorAll('#color-palette .color-dot').length).toBe(6);
    expect(el.querySelector('#color-palette .color-dot.selected')?.getAttribute('title')).toBe('yellow');
    expect(el.querySelector('#year')?.textContent).toBe(String(new Date().getFullYear()));
    expect(el.querySelector('footer')?.textContent).toContain('Notevelly');
    expect(el.querySelector('footer')?.textContent).toContain('OCEAN');
    expect(el.querySelector('#board')).toBeTruthy();
    expect(el.querySelector('#toast')).toBeTruthy();
  });

  it('should add a note with selected color and persist to localStorage', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const dots = el.querySelectorAll<HTMLElement>('#color-palette .color-dot');
    dots[2].click(); // blue
    fixture.detectChanges();

    expect(dots[2].classList.contains('selected')).toBe(true);
    expect(dots[0].classList.contains('selected')).toBe(false);

    el.querySelector<HTMLButtonElement>('#add-btn')?.click();
    fixture.detectChanges();

    const notes = el.querySelectorAll('#board .sticky-note');
    expect(notes.length).toBe(1);
    expect(notes[0].classList.contains('bg-blue-note')).toBe(true);

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    expect(saved.length).toBe(1);
    expect(saved[0].color).toBe('bg-blue-note');
    expect(saved[0].w).toBe(250);
    expect(saved[0].h).toBe(250);
  });

  it('should edit text, cycle color, bring note to front, and delete with fade-out', async () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const addBtn = el.querySelector<HTMLButtonElement>('#add-btn')!;
    addBtn.click();
    addBtn.click();
    fixture.detectChanges();

    const noteEls = el.querySelectorAll<HTMLElement>('#board .sticky-note');
    expect(noteEls.length).toBe(2);

    // Edit text on first note
    const textarea = noteEls[0].querySelector<HTMLTextAreaElement>('textarea.note-content')!;
    textarea.value = 'Hello HashBoard!';
    textarea.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    let saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    expect(saved[0].text).toBe('Hello HashBoard!');

    // Cycle color on first note (yellow -> green)
    noteEls[0].querySelector<HTMLButtonElement>('.color-btn')?.click();
    fixture.detectChanges();
    expect(noteEls[0].classList.contains('bg-green-note')).toBe(true);

    // Bring first note to front
    noteEls[0].dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    fixture.detectChanges();
    expect(noteEls[0].classList.contains('active-note')).toBe(true);
    expect(Number(noteEls[0].style.zIndex)).toBe(2);

    // Delete first note
    noteEls[0].querySelector<HTMLButtonElement>('.delete-btn')?.click();
    fixture.detectChanges();
    expect(noteEls[0].classList.contains('deleting')).toBe(true);

    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    expect(saved.length).toBe(1);

    vi.advanceTimersByTime(200);
    fixture.detectChanges();
    expect(el.querySelectorAll('#board .sticky-note').length).toBe(1);
  });

  it('should drag and resize a note with minimum 150x150 dimensions', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    el.querySelector<HTMLButtonElement>('#add-btn')?.click();
    fixture.detectChanges();

    const noteEl = el.querySelector<HTMLElement>('#board .sticky-note')!;
    const initialX = parseFloat(noteEl.style.left);
    const initialY = parseFloat(noteEl.style.top);

    // Drag header by (+40, +25)
    const header = noteEl.querySelector<HTMLElement>('.note-header')!;
    header.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 100, clientY: 100 }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 140, clientY: 125 }));
    window.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();

    expect(parseFloat(noteEl.style.left)).toBeCloseTo(initialX + 40, 2);
    expect(parseFloat(noteEl.style.top)).toBeCloseTo(initialY + 25, 2);

    // Resize below min 150x150, then larger
    const handle = noteEl.querySelector<HTMLElement>('.ui-resizable-se')!;
    handle.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, button: 0, clientX: 250, clientY: 250 }));
    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 50, clientY: 50 }));
    fixture.detectChanges();
    expect(parseFloat(noteEl.style.width)).toBe(150);
    expect(parseFloat(noteEl.style.height)).toBe(150);

    window.dispatchEvent(new MouseEvent('mousemove', { clientX: 350, clientY: 320 }));
    window.dispatchEvent(new MouseEvent('mouseup'));
    fixture.detectChanges();
    expect(parseFloat(noteEl.style.width)).toBe(350);
    expect(parseFloat(noteEl.style.height)).toBe(320);

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    expect(saved[0].w).toBe(350);
    expect(saved[0].h).toBe(320);
  });

  it('should toggle dark mode and persist theme preference', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(document.body.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_KEY)).toBe('light');

    el.querySelector<HTMLButtonElement>('#theme-btn')?.click();
    fixture.detectChanges();

    expect(document.body.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_KEY)).toBe('dark');
    expect(el.querySelector('#icon-sun')?.classList.contains('hidden')).toBe(false);
    expect(el.querySelector('#icon-moon')?.classList.contains('hidden')).toBe(true);
  });

  it('should share board to clipboard and load shared board from URL hash with unicode', async () => {
    vi.useFakeTimers();
    const notesPayload = [
      {
        id: '101',
        text: 'Shared 🚀 note',
        x: 100,
        y: 120,
        w: 250,
        h: 250,
        color: 'bg-pink-note',
        rot: 1.5,
        zIndex: 3,
      },
    ];
    const json = JSON.stringify(notesPayload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    const encoded = btoa(bin);
    window.history.replaceState('', '', `/#board=${encoded}`);

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const noteEls = el.querySelectorAll<HTMLElement>('#board .sticky-note');
    expect(noteEls.length).toBe(1);
    expect(noteEls[0].classList.contains('bg-pink-note')).toBe(true);
    expect(noteEls[0].querySelector<HTMLTextAreaElement>('textarea')?.value).toBe('Shared 🚀 note');
    expect(el.querySelector('#toast')?.textContent?.trim()).toBe('Shared board loaded! 🚀');

    // Share button writes URL to clipboard
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    el.querySelector<HTMLButtonElement>('#share-btn')?.click();
    await Promise.resolve();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledTimes(1);
    expect(writeText.mock.calls[0][0]).toContain('#board=');
    expect(el.querySelector('#toast')?.textContent?.trim()).toBe('Share link copied! 🔗');
  });

  it('should clear board after confirmation', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    el.querySelector<HTMLButtonElement>('#add-btn')?.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('#board .sticky-note').length).toBe(1);

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    el.querySelector<HTMLButtonElement>('#clear-btn')?.click();
    fixture.detectChanges();

    expect(el.querySelectorAll('#board .sticky-note').length).toBe(0);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).toEqual([]);
  });

  it('should avoid horizontal scrollbar artifacts in navbar and keep notes inside 320px mobile viewport', () => {
    const origWidth = window.innerWidth;
    const origHeight = window.innerHeight;
    Object.defineProperty(window, 'innerWidth', { value: 320, configurable: true });
    Object.defineProperty(window, 'innerHeight', { value: 568, configurable: true });

    try {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const el = fixture.nativeElement as HTMLElement;

      const palette = el.querySelector<HTMLElement>('#color-palette')!;
      expect(palette.querySelectorAll('.color-dot').length).toBe(6);
      expect(el.querySelector('.no-scrollbar')).toBeNull();
      expect(el.querySelector('.overflow-x-auto')).toBeNull();

      const board = el.querySelector<HTMLElement>('#board')!;
      expect(board.classList.contains('overflow-x-hidden')).toBe(true);
      expect(board.classList.contains('sm:overflow-visible')).toBe(true);

      el.querySelector<HTMLButtonElement>('#add-btn')?.click();
      fixture.detectChanges();

      const noteEl = el.querySelector<HTMLElement>('#board .sticky-note')!;
      const left = parseFloat(noteEl.style.left);
      const width = parseFloat(noteEl.style.width);
      expect(left).toBeGreaterThanOrEqual(12);
      expect(left + width).toBeLessThanOrEqual(308);
    } finally {
      Object.defineProperty(window, 'innerWidth', { value: origWidth, configurable: true });
      Object.defineProperty(window, 'innerHeight', { value: origHeight, configurable: true });
    }
  });

  it('should toggle mobile Settings menu, trigger theme/clear actions, and close on outside click or Escape', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const settingsBtn = el.querySelector<HTMLButtonElement>('#settings-btn')!;
    expect(settingsBtn).toBeTruthy();
    expect(settingsBtn.getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('#settings-menu')).toBeNull();

    // Open menu
    settingsBtn.click();
    fixture.detectChanges();
    expect(settingsBtn.getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('#settings-menu')).toBeTruthy();
    expect(el.querySelectorAll('#mobile-color-palette .color-dot').length).toBe(6);
    expect(el.querySelector('#mobile-color-palette .color-dot.selected')?.getAttribute('title')).toBe('yellow');
    expect(el.querySelector('#mobile-theme-btn')?.textContent).toContain('Dark Mode');
    expect(el.querySelector('#mobile-clear-btn')?.textContent).toContain('Clear Board');

    // Selecting a color inside mobile Settings keeps the menu open and updates active selection
    const mobileDots = el.querySelectorAll<HTMLElement>('#mobile-color-palette .color-dot');
    mobileDots[3].click(); // pink
    fixture.detectChanges();
    expect(el.querySelector('#settings-menu')).toBeTruthy();
    expect(mobileDots[3].classList.contains('selected')).toBe(true);
    expect(el.querySelectorAll<HTMLElement>('#color-palette .color-dot')[3].classList.contains('selected')).toBe(true);

    // Toggle theme via mobile menu item -> toggles dark mode and closes menu
    el.querySelector<HTMLButtonElement>('#mobile-theme-btn')?.click();
    fixture.detectChanges();
    expect(document.body.classList.contains('dark')).toBe(true);
    expect(el.querySelector('#settings-menu')).toBeNull();

    // Re-open -> label switches to Light Mode; clicking outside closes menu
    settingsBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('#mobile-theme-btn')?.textContent).toContain('Light Mode');
    document.body.click();
    fixture.detectChanges();
    expect(el.querySelector('#settings-menu')).toBeNull();

    // Re-open -> Escape closes menu
    settingsBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('#settings-menu')).toBeTruthy();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelector('#settings-menu')).toBeNull();

    // Re-open -> Clear Board triggers confirmation, clears notes, and closes menu
    el.querySelector<HTMLButtonElement>('#add-btn')?.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('#board .sticky-note').length).toBe(1);

    settingsBtn.click();
    fixture.detectChanges();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    el.querySelector<HTMLButtonElement>('#mobile-clear-btn')?.click();
    fixture.detectChanges();

    expect(el.querySelector('#settings-menu')).toBeNull();
    expect(el.querySelectorAll('#board .sticky-note').length).toBe(0);
  });
});
