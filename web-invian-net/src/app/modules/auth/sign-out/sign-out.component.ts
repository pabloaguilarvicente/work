import { I18nPluralPipe } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '@modules/auth/auth.service';
import { TranslateModule } from '@ngx-translate/core';
import { Subject, finalize, takeUntil, takeWhile, tap, timer } from 'rxjs';

@Component({
    selector: 'app-sign-out',
    templateUrl: './sign-out.component.html',
    imports: [I18nPluralPipe, RouterLink, TranslateModule],
})
export class AuthSignOutComponent implements OnInit, OnDestroy {
    public countdown = 5;
    public countdownMapping: Record<string, string> = {
        '=1': '# seg',
        other: '# segs',
    };

    private onDestroy: Subject<void> = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private authService: AuthService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        // Sign out
        this.authService.signOut();

        // Redirect after the countdown
        timer(1000, 1000)
            .pipe(
                takeUntil(this.onDestroy),
                takeWhile(() => this.countdown > 0),
                tap(() => this.countdown--),
                finalize(() => {
                    this.router.navigate(['sign-in']);
                })
            )
            .subscribe();
    }

    /**
     * On destroy
     */
    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }
}
