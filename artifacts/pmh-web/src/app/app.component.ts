import { Component } from '@angular/core';
import { ShellComponent } from './layout/shell.component';

@Component({
  selector: 'pmh-root',
  imports: [ShellComponent],
  template: `<pmh-shell />`,
})
export class AppComponent {}
