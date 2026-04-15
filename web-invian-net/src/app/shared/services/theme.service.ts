import { Injectable } from '@angular/core';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ThemeService {
    private _isDarkTheme: boolean;
    /**
     * Emits when the theme changes.
     * @type {Subject<boolean>}
     * If true, the dark theme is active.
     * If false, the light theme is active.
     */
    private _themeChange: Subject<boolean>;

    constructor() {
        this._isDarkTheme = document.body.classList.contains('dark');
        this._themeChange = new Subject<boolean>();

        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    const isDark = document.body.classList.contains('dark');
                    if (isDark !== this._isDarkTheme) {
                        this._isDarkTheme = isDark;
                        this._themeChange.next(isDark);
                    }
                }
            });
        });

        observer.observe(document.body, {
            attributes: true,
            attributeFilter: ['class'],
        });
    }

    get isDarkTheme(): boolean {
        return this._isDarkTheme;
    }

    get themeChange(): Observable<boolean> {
        return this._themeChange.asObservable();
    }
}
