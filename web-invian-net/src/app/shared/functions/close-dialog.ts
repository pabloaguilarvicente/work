import { inject, Injectable } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { isArray } from 'lodash-es';
import { filter, fromEvent, Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class InvianCloseDialog<T> {
    private _matDialogRef = inject(MatDialogRef<T>);
    private _invianConfirmation = inject(InvianConfirmationService);

    /**
     * Handle background click and keyboard escape to close dialog
     */
    public beforeClose(): Subject<void> {
        const closeSubject = new Subject<void>();

        this._matDialogRef
            .backdropClick()
            .pipe(takeUntil(this._matDialogRef.afterClosed()))
            .subscribe(() => {
                closeSubject.next();
                if (!this._matDialogRef.disableClose) {
                    closeSubject.next();
                }
            });

        fromEvent<KeyboardEvent>(document, 'keydown')
            .pipe(
                takeUntil(this._matDialogRef.afterClosed()),
                filter((event) => event.key === 'Escape')
            )
            .subscribe(() => {
                closeSubject.next();
                if (!this._matDialogRef.disableClose) {
                    closeSubject.next();
                }
            });

        return closeSubject;
    }

    /**
     * Close the dialog
     */
    public closeDialog(formGroup: FormGroup | FormControl | FormGroup[] | FormControl[]): void {
        let dirty = false;

        if (isArray(formGroup)) {
            dirty = formGroup.some((group) => group.dirty);
        } else {
            dirty = formGroup.dirty;
        }

        if (!dirty) {
            this._matDialogRef.close();
            return;
        }

        this._invianConfirmation
            .unsavedChanges()
            .afterClosed()
            .subscribe((result) => {
                if (result === 'confirmed') {
                    this._matDialogRef.close();
                }
            });
    }
}
