import { DOCUMENT } from '@angular/common';
import { Component, OnDestroy, computed, inject, input, output } from '@angular/core';
import { StickyNote } from '../../models/note.model';

export interface NotePositionEvent {
  x: number;
  y: number;
  persist: boolean;
}

export interface NoteSizeEvent {
  w: number;
  h: number;
  persist: boolean;
}

@Component({
  selector: 'app-sticky-note',
  templateUrl: './sticky-note.component.html',
  host: {
    style: 'display: contents',
  },
})
export class StickyNoteComponent implements OnDestroy {
  private readonly document = inject(DOCUMENT);

  readonly note = input.required<StickyNote>();
  readonly isActive = input<boolean>(false);
  readonly isDeleting = input<boolean>(false);

  readonly activate = output<void>();
  readonly delete = output<void>();
  readonly cycleColor = output<void>();
  readonly textChange = output<string>();
  readonly positionChange = output<NotePositionEvent>();
  readonly sizeChange = output<NoteSizeEvent>();

  protected readonly safeZ = computed(() => Math.min(this.note().zIndex || 1, 9998));

  private cleanupListeners: (() => void) | null = null;

  ngOnDestroy(): void {
    this.stopTracking();
  }

  protected onNoteActivate(): void {
    this.activate.emit();
  }

  protected onCycleColor(event: MouseEvent): void {
    event.stopPropagation();
    this.cycleColor.emit();
  }

  protected onDelete(event: MouseEvent): void {
    event.stopPropagation();
    this.delete.emit();
  }

  protected onTextareaInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.textChange.emit(target.value);
  }

  protected onDragMouseDown(event: MouseEvent): void {
    if (event.button !== 0 || this.isHeaderButton(event.target)) {
      return;
    }
    event.preventDefault();
    this.startDrag(event.clientX, event.clientY, 'mouse');
  }

  protected onDragTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1 || this.isHeaderButton(event.target)) {
      return;
    }
    event.preventDefault();
    const touch = event.touches[0];
    this.startDrag(touch.clientX, touch.clientY, 'touch');
  }

  protected onResizeMouseDown(event: MouseEvent): void {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    this.startResize(event.clientX, event.clientY, 'mouse');
  }

  protected onResizeTouchStart(event: TouchEvent): void {
    if (event.touches.length !== 1) {
      return;
    }
    event.preventDefault();
    const touch = event.touches[0];
    this.startResize(touch.clientX, touch.clientY, 'touch');
  }

  private isHeaderButton(target: EventTarget | null): boolean {
    return target instanceof Element && target.closest('button') !== null;
  }

  private getPageCoords(clientX: number, clientY: number): { pageX: number; pageY: number } {
    const win = this.document.defaultView;
    return {
      pageX: clientX + (win?.scrollX ?? 0),
      pageY: clientY + (win?.scrollY ?? 0),
    };
  }

  private startDrag(clientX: number, clientY: number, mode: 'mouse' | 'touch'): void {
    this.stopTracking();
    const win = this.document.defaultView;
    if (!win) {
      return;
    }

    const start = this.getPageCoords(clientX, clientY);
    const startX = this.note().x;
    const startY = this.note().y;
    let latestX = startX;
    let latestY = startY;

    const update = (moveClientX: number, moveClientY: number, persist: boolean) => {
      const current = this.getPageCoords(moveClientX, moveClientY);
      latestX = startX + (current.pageX - start.pageX);
      latestY = startY + (current.pageY - start.pageY);
      this.positionChange.emit({ x: latestX, y: latestY, persist });
    };

    const finish = () => {
      this.stopTracking();
      this.positionChange.emit({ x: latestX, y: latestY, persist: true });
    };

    this.attachTrackingListeners(win, mode, update, finish);
  }

  private startResize(clientX: number, clientY: number, mode: 'mouse' | 'touch'): void {
    this.stopTracking();
    const win = this.document.defaultView;
    if (!win) {
      return;
    }

    const start = this.getPageCoords(clientX, clientY);
    const startW = this.note().w;
    const startH = this.note().h;
    let latestW = startW;
    let latestH = startH;

    const update = (moveClientX: number, moveClientY: number, persist: boolean) => {
      const current = this.getPageCoords(moveClientX, moveClientY);
      latestW = Math.max(150, startW + (current.pageX - start.pageX));
      latestH = Math.max(150, startH + (current.pageY - start.pageY));
      this.sizeChange.emit({ w: latestW, h: latestH, persist });
    };

    const finish = () => {
      this.stopTracking();
      this.sizeChange.emit({ w: latestW, h: latestH, persist: true });
    };

    this.attachTrackingListeners(win, mode, update, finish);
  }

  private attachTrackingListeners(
    win: Window,
    mode: 'mouse' | 'touch',
    onMove: (clientX: number, clientY: number, persist: boolean) => void,
    onEnd: () => void,
  ): void {
    if (mode === 'mouse') {
      const handleMouseMove = (moveEvent: MouseEvent) => {
        onMove(moveEvent.clientX, moveEvent.clientY, false);
      };
      const handleMouseUp = () => {
        onEnd();
      };
      win.addEventListener('mousemove', handleMouseMove);
      win.addEventListener('mouseup', handleMouseUp);
      this.cleanupListeners = () => {
        win.removeEventListener('mousemove', handleMouseMove);
        win.removeEventListener('mouseup', handleMouseUp);
      };
      return;
    }

    const handleTouchMove = (moveEvent: TouchEvent) => {
      if (moveEvent.touches.length > 0) {
        moveEvent.preventDefault();
        const touch = moveEvent.touches[0];
        onMove(touch.clientX, touch.clientY, false);
      }
    };
    const handleTouchEnd = () => {
      onEnd();
    };
    win.addEventListener('touchmove', handleTouchMove, { passive: false });
    win.addEventListener('touchend', handleTouchEnd);
    win.addEventListener('touchcancel', handleTouchEnd);
    this.cleanupListeners = () => {
      win.removeEventListener('touchmove', handleTouchMove);
      win.removeEventListener('touchend', handleTouchEnd);
      win.removeEventListener('touchcancel', handleTouchEnd);
    };
  }

  private stopTracking(): void {
    if (this.cleanupListeners) {
      this.cleanupListeners();
      this.cleanupListeners = null;
    }
  }
}
