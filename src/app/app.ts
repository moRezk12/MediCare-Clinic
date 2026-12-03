import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { I18nService, ThemeService } from './core/services';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent, ToastContainerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  // Ensures I18nService & ThemeService initialize HTML dir/lang/dark class immediately on startup
  readonly i18n = inject(I18nService);
  readonly theme = inject(ThemeService);
}
