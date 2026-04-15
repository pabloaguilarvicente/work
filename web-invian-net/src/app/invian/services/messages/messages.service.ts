import { Injectable } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { InvianMessages, InvianMessagesModels } from '@invian/services/messages/messages.models';
import { InvianMessagesSnackbarComponent } from '@invian/services/messages/snackbar/snackbar.component';

@Injectable({
    providedIn: 'root',
})
export class InvianMessagesService {
    /**
     * Constructor
     */
    constructor(private matSnackBar: MatSnackBar) {}

    /**
     * @param data type InvianMessagesModels
     */
    open(data: InvianMessagesModels): void {
        const value = new InvianMessages(data);

        this.matSnackBar.openFromComponent(InvianMessagesSnackbarComponent, {
            duration: value.miliseconds,
            data: value,
            panelClass: 'invian-snackbar',
        });
    }

    /**
     * @param message type string
     * @param title type string
     */
    success(message: string, title?: string, subtitle?: string): void {
        const value = new InvianMessages({
            type: 'success',
            title: title,
            subtitle: subtitle,
            message: message,
        });

        this.matSnackBar.openFromComponent(InvianMessagesSnackbarComponent, {
            duration: value.miliseconds,
            data: value,
            panelClass: 'invian-snackbar',
        });
    }

    /**
     * @param message type string
     * @param title type string
     */
    error(message: string, title?: string, subtitle?: string): void {
        const value = new InvianMessages({
            type: 'error',
            title: title,
            subtitle: subtitle,
            message: message,
            miliseconds: 8000,
            action: 'close.label',
        });

        this.matSnackBar.openFromComponent(InvianMessagesSnackbarComponent, {
            duration: value.miliseconds,
            data: value,
            panelClass: 'invian-snackbar',
        });
    }
}
