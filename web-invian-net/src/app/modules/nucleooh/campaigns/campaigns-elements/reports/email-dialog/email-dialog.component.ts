import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipEditedEvent, MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Languages } from '@core/translate/translate.model';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule } from '@ngx-translate/core';
import { Person } from '@shared/models/profile.models';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { ReportsService } from '@shared/services/reports/reports.service';

interface SendEmailDialogData {
    reportId: number;
    campaign: Campaign;
}

@Component({
    selector: 'app-campaigns-email-dialog',
    templateUrl: './email-dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatChipsModule,
        MatDatepickerModule,
        TranslateModule,
    ],
})
export class EmailDialogComponent implements OnInit {
    formGroup!: FormGroup;
    loading = true;

    addOnBlur = true;
    readonly separatorKeysCodes = [ENTER, COMMA] as const;
    emails: string[] = [];
    emailError = false;

    personData?: Person;

    constructor(
        @Inject(MAT_DIALOG_DATA) public data: SendEmailDialogData,
        private matDialogRef: MatDialogRef<EmailDialogComponent>,
        private advertiserService: AdvertisersService,
        private reportsService: ReportsService,
        private invianMessages: InvianMessagesService,
        private profileService: ProfileService
    ) {
        this.formGroup = new FormGroup({
            emails: new FormControl([], [Validators.required]),
            subject: new FormControl('', [Validators.required]),
            start_date: new FormControl('', [Validators.required]),
            finish_date: new FormControl('', [Validators.required]),
            campaign_name: new FormControl('', [Validators.required]),
            advertiser_name: new FormControl('', [Validators.required]),
            logo_url: new FormControl(''),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.formGroup.controls['campaign_name'].setValue(this.data.campaign?.name);
        this.formGroup.controls['advertiser_name'].setValue(this.data.campaign?.advertiser?.name);
        this.formGroup.controls['start_date'].setValue(this.data.campaign?.start_date);
        this.formGroup.controls['finish_date'].setValue(this.data.campaign?.finish_date);

        this.getPersonData();
        this.getContacts();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get contacts from the API
     */
    private getContacts(): void {
        if (!this.data?.campaign?.advertiser) return;

        this.loading = true;
        this.formGroup.disable();

        const params: QueryParams = {
            fields: ['email'],
            sort: { created_at: SortDirection.DESC },
            advertisers: this.data.campaign.advertiser.id,
        };

        this.advertiserService.getAdvertiserContacts(params).subscribe({
            next: (response) => {
                this.emails = response.data.map((contact) => contact.email);
                this.loading = false;

                this.formGroup.controls['logo_url'].enable();
                this.formGroup.controls['emails'].enable();
                this.formGroup.controls['subject'].enable();
            },
        });
    }

    private getPersonData(): void {
        const profile = this.profileService.profile;

        if (!profile) return;

        this.personData = profile.person;

        if (this.personData?.avatar_url) {
            this.personData.avatar_url = BaseUrl.format(this.personData.avatar_url);
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    addEmail(event: MatChipInputEvent): void {
        const value = (event.value || '').trim();
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

        if (value && emailRegex.test(value)) {
            this.emails.push(value);
        } else {
            event.chipInput?.clear();
            this.emailError = true;
        }

        event.chipInput.clear();
    }

    removeEmail(email: string): void {
        const index = this.emails.indexOf(email);

        if (index >= 0) {
            this.emails.splice(index, 1);
        }
    }

    editEmail(email: string, event: MatChipEditedEvent) {
        const value = event.value.trim();

        if (!value) {
            this.removeEmail(email);
            return;
        }

        const index = this.emails.indexOf(email);
        if (index >= 0) {
            this.emails[index] = value;
        }
    }

    onCancel(): void {
        this.formGroup.reset();
        this.matDialogRef.close();
    }

    onSendEmail(): void {
        if (this.formGroup.invalid || this.loading || !this.personData) {
            return;
        }

        const formValue = this.formGroup.value;
        this.loading = true;
        this.formGroup.disable();
        const body = {
            subject: formValue.subject || null,
            emails: this.emails,
            lang: Languages.getLanguage().toLowerCase(),
            sender: {
                by: {
                    name: this.personData.name,
                    lastname: this.personData.lastname,
                    avatar_url: this.personData.avatar_url,
                    email: this.personData.email,
                },
                at: Dates.format(new Date(), DateFormat.DATETIME_01),
            },
            campaign: {
                name: formValue.campaign_name,
                start: Dates.format(formValue.start_date, DateFormat.DATE_01),
                end: Dates.format(formValue.finish_date, DateFormat.DATE_01),
            },
            advertiser: {
                name: formValue.advertiser_name,
            },
        };

        this.reportsService.sendEmail(this.data.reportId, body).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                this.loading = false;
                this.matDialogRef.close();
            },
        });
    }
}
