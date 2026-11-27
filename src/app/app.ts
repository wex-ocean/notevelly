import { Component, OnInit, inject } from '@angular/core';
import { FooterComponent } from './components/footer/footer.component';
import { NavbarComponent } from './components/navbar/navbar.component';
import { StickyNoteComponent } from './components/sticky-note/sticky-note.component';
import { ToastComponent } from './components/toast/toast.component';
import { HashboardService } from './services/hashboard.service';

@Component({
  imports: [NavbarComponent, ToastComponent, StickyNoteComponent, FooterComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {
  protected readonly board = inject(HashboardService);

  ngOnInit(): void {
    this.board.init();
  }
}
