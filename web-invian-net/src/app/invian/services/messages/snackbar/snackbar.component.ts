import { NgClass } from '@angular/common';
import { Component, Inject, ViewEncapsulation } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MAT_SNACK_BAR_DATA, MatSnackBarModule, MatSnackBarRef } from '@angular/material/snack-bar';
import { InvianMessages } from '@invian/services/messages/messages.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'invian-messages-snackbar',
    templateUrl: './snackbar.component.html',
    styleUrls: ['./snackbar.component.scss'],
    encapsulation: ViewEncapsulation.None,
    imports: [NgClass, MatIconModule, MatSnackBarModule, MatButtonModule, TranslateModule],
})
export class InvianMessagesSnackbarComponent {
    /**
     * Constructor
     */
    constructor(
        private snackbarRef: MatSnackBarRef<InvianMessagesSnackbarComponent>,
        @Inject(MAT_SNACK_BAR_DATA) public data: InvianMessages
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public dismiss(): void {
        this.snackbarRef.dismiss();
    }
}
