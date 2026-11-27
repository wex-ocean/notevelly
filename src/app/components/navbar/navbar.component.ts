import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { HashboardService } from '../../services/hashboard.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  host: {
    style: 'display: contents',
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeSettings()',
  },
})
export class NavbarComponent {
  protected readonly board = inject(HashboardService);
  protected readonly settingsOpen = signal(false);

  private readonly settingsContainer = viewChild<ElementRef<HTMLElement>>('settingsContainer');

  protected toggleSettings(event: MouseEvent): void {
    event.stopPropagation();
    this.settingsOpen.update((open) => !open);
  }

  protected closeSettings(): void {
    this.settingsOpen.set(false);
  }

  protected onMobileToggleTheme(): void {
    this.board.toggleTheme();
    this.closeSettings();
  }

  protected onMobileClearBoard(): void {
    this.closeSettings();
    this.board.clearBoard();
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.settingsOpen()) {
      return;
    }
    const container = this.settingsContainer()?.nativeElement;
    if (container && !container.contains(event.target as Node)) {
      this.closeSettings();
    }
  }
}
