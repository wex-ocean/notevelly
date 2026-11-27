import { Component, inject } from '@angular/core';
import { HashboardService } from '../../services/hashboard.service';

@Component({
  selector: 'app-toast',
  templateUrl: './toast.component.html',
  host: {
    style: 'display: contents',
  },
})
export class ToastComponent {
  protected readonly board = inject(HashboardService);
}
