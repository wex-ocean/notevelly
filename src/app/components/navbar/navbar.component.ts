import { Component, inject } from '@angular/core';
import { HashboardService } from '../../services/hashboard.service';

@Component({
  selector: 'app-navbar',
  templateUrl: './navbar.component.html',
  host: {
    style: 'display: contents',
  },
})
export class NavbarComponent {
  protected readonly board = inject(HashboardService);
}
