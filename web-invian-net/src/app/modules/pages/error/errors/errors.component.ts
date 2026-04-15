import { Clipboard } from '@angular/cdk/clipboard';
import { Component, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { environment } from '@environment';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { INVIAN_VERSION } from '@invian/version';
import { ErrorData, getEnvironmentType } from '@modules/pages/error/errors/errors.model';
import { ErrorsService } from '@modules/pages/error/errors/errors.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { Person } from '@shared/models/profile.models';
import { ProfileService } from '@shared/services/profile.service';
import { set } from 'lodash-es';

@Component({
    selector: 'pages-errors',
    templateUrl: './errors.component.html',
    imports: [MatButtonModule, MatIconModule, RouterLink, MatProgressSpinnerModule, TranslateModule],
})
export class ErrorsComponent implements OnInit {
    public errorData?: ErrorData | null;
    public loading = false;
    public person?: Person;
    public currentEnviroment = getEnvironmentType();
    public invianVersion = INVIAN_VERSION;

    /**
     * Constructor
     */
    constructor(
        private clipboard: Clipboard,
        private translateService: TranslateService,
        private errorsService: ErrorsService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService
    ) {}

    ngOnInit(): void {
        this.getErrorData();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get error data
     */
    private getErrorData(): void {
        this.errorData = this.errorsService.errorData;

        if (this.errorData) {
            this.postErrorData(this.errorData);
        }
    }

    /**
     * Post error data
     */
    private postErrorData(errorData: ErrorData): void {
        this.loading = true;
        this.errorsService.post(errorData).subscribe({
            next: (response) => {
                this.errorData = response.data;
                this.loading = false;
            },
            error: () => {
                set(errorData, 'path', environment.apiUrl + this.errorData?.path);
                this.person = this.profileService.profile?.person;
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Copy to clipboard
     */
    public copyToClipboard(): void {
        this.invianMessages.success('copy_to_clipboard.copied');

        const message = [
            this.errorData?.id ? `ID: ${this.currentEnviroment}${this.errorData?.id}\n` : '',
            `${this.translateService.instant('message.label')}: ${this.errorData?.response.message || this.errorData?.response}\n`,
            !this.errorData?.id ? `Path: ${this.errorData?.path}\n` : '',
            !this.errorData?.id ? `${this.translateService.instant('version.label')}: ${this.invianVersion}\n` : '',
            !this.errorData?.id && this.person
                ? `${this.translateService.instant('email.label')}: ${this.person.email}\n`
                : '',
        ].join('');

        this.clipboard.copy(message);
    }
}
