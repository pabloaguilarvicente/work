import { inject, Injectable } from '@angular/core';
import { NavigationExtras, Router } from '@angular/router';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class CancelationService {
    private router = inject(Router);
    private invianConfirmation = inject(InvianConfirmationService);

    /**
     * Handle cancel event
     * @param edition : boolean - true = edit, false = add
     * @param dirty : boolean - true = dirty, false = pristine
     * @param route : string - route to navigate when the mode is add
     * @param callback : function - callback function to execute when the mode is edit
     * @param routeParams : NavigationExtras - route params to navigate when the mode is add
     * @returns
     */
    public onCancel(
        edition: boolean,
        dirty: boolean,
        route: string,
        callback?: () => void,
        routeParams?: NavigationExtras
    ): Observable<boolean> {
        if (edition) {
            if (dirty) {
                return this.invianConfirmation
                    .unsavedChanges()
                    .afterClosed()
                    .pipe(
                        map((result) => {
                            if (result === 'confirmed') {
                                if (callback) callback();
                                return true;
                            } else {
                                return false;
                            }
                        })
                    );
            } else {
                if (callback) callback();
                return of(true);
            }
        } else {
            if (dirty) {
                return this.invianConfirmation
                    .unsavedChanges()
                    .afterClosed()
                    .pipe(
                        map((result) => {
                            if (result === 'confirmed') {
                                this.router.navigate([route], routeParams);
                                return true;
                            } else {
                                return false;
                            }
                        })
                    );
            } else {
                this.router.navigate([route], routeParams);
                return of(true);
            }
        }
    }
}
