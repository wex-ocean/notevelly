import { Component } from '@angular/core';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  host: {
    style: 'display: contents',
  },
})
export class FooterComponent {
  protected readonly currentYear = new Date().getFullYear();
}
