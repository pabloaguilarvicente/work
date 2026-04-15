/* eslint-disable @typescript-eslint/no-explicit-any */
import { DialogRef } from '@angular/cdk/dialog';
import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipEditedEvent, MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSlideToggleChange, MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Router } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { Files } from '@invian/components/media-files/media-files.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { TranslateModule } from '@ngx-translate/core';
import { Report } from '@shared/services/reports/reports.model';
import { ReportsService } from '@shared/services/reports/reports.service';

export interface SelectedItemsExportData {
    campaign?: Campaign | null;
    rangeDate?: DateRange<Date>;
    responsable: string;
    segment?: Segment | null;
    selected: any[];
    template: number;
}

@Component({
    selector: 'pop-v1-proofs-board-export',
    templateUrl: './export.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatDatepickerModule,
        MatDialogModule,
        MatSlideToggleModule,
        MatChipsModule,
        MatIconModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatInputModule,
        TranslateModule,
    ],
    animations: fuseAnimations,
})
export class PopBoardExportComponent {
    readonly separatorKeysCodes = [ENTER, COMMA] as const;

    public emailError = false;
    public emailFormGroup = new FormGroup<any>({});
    public enableEmail = false;
    public loading = false;
    public reportFormGroup = new FormGroup<any>({});

    constructor(
        private router: Router,
        @Inject(MAT_DIALOG_DATA) public data: SelectedItemsExportData,
        private dialog: DialogRef<PopBoardExportComponent>,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private reportsService: ReportsService,
        private contactsService: AdvertisersService
    ) {
        this.emailFormGroup = new FormGroup({
            subject: new FormControl(''),
            to: new FormControl<string[] | null>(null),
        });

        this.reportFormGroup = new FormGroup({
            campaign: new FormControl<string | null>(null, [Validators.required]),
            advertiser: new FormControl<string | null>(null, [Validators.required]),
            segment: new FormControl<string | null>(null),
            start_date: new FormControl<Date | null>(null, [Validators.required]),
            finish_date: new FormControl<Date | null>(null, [Validators.required]),
        });

        if (this.data.campaign) {
            this.reportFormGroup.controls['campaign'].setValue(this.data.campaign.name);
            this.reportFormGroup.controls['campaign'].disable();

            this.reportFormGroup.controls['advertiser'].setValue(this.data.campaign.advertiser.name);
            this.reportFormGroup.controls['advertiser'].disable();
        }

        if (this.data.segment) {
            this.reportFormGroup.controls['segment'].setValue(this.data.segment.name);
            this.reportFormGroup.controls['segment'].disable();

            this.reportFormGroup.controls['start_date'].setValue(this.data.segment.start_date);

            this.reportFormGroup.controls['finish_date'].setValue(this.data.segment.finish_date);
        }

        if (this.data.rangeDate) {
            this.reportFormGroup.controls['start_date'].setValue(this.data.rangeDate.start);
            this.reportFormGroup.controls['finish_date'].setValue(this.data.rangeDate.end);
        }
    }

    addEmail(event: MatChipInputEvent): void {
        const value = (event.value || '').trim();
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        const emailList = this.emailFormGroup.controls['to'].value;

        if (value && emailRegex.test(value)) {
            emailList.push(value);
            this.emailFormGroup.controls['to'].setValue(emailList);
        }

        event.chipInput.clear();
    }

    editEmail(email: string, event: MatChipEditedEvent) {
        const emailList = this.emailFormGroup.controls['to'].value;
        const value = event.value.trim();

        if (!value) {
            this.removeEmail(email);
            return;
        }

        const index = emailList.indexOf(email);
        if (index >= 0) {
            emailList[index] = value;
        }
    }

    public onCloseDialog(): void {
        this.emailFormGroup.reset();

        this.emailError = false;
        this.dialog.close();
    }

    public onSave(): void {
        let email = null;

        if (this.enableEmail) {
            email = {
                subject: this.emailFormGroup.get('subject')?.value,
                to: this.emailFormGroup.get('to')?.value,
            };
        }

        if ((this.enableEmail && this.emailFormGroup.invalid) || this.reportFormGroup.invalid) {
            return;
        }

        this.loading = true;

        const params = {
            actions: {
                email: email,
            },
            data: this.data.selected,
            metadata: {
                timestamp: Dates.format(new Date(), DateFormat.DATETIME_01),
                title: 'Report',
                filename: null,
                campaign: {
                    id: this.data.campaign?.id,
                    name: this.reportFormGroup.controls['campaign'].value,
                    description: this.data.campaign?.description,
                    start_date: Dates.format(this.reportFormGroup.controls['start_date'].value, DateFormat.DATE_01),
                    finish_date: Dates.format(this.reportFormGroup.controls['finish_date'].value, DateFormat.DATE_01),
                    advertiser: this.data.campaign?.advertiser
                        ? this.data.campaign.advertiser
                        : {
                              name: this.reportFormGroup.controls['advertiser'].value,
                              business_name: this.reportFormGroup.controls['advertiser'].value,
                          },
                    period: `${Dates.format(
                        this.reportFormGroup.controls['start_date'].value,
                        DateFormat.DATE_01
                    )} / ${Dates.format(this.reportFormGroup.controls['finish_date'].value, DateFormat.DATE_01)} ${
                        DateFormat.START_HOUR
                    }`,
                    responsable: this.data.campaign?.responsable,
                    contract_code: this.data.campaign?.contract_code,
                    operation: this.data.campaign?.operation,
                },
                faces: this.data.selected.length,
                executive: this.data.campaign?.responsable.name + ' ' + this.data.campaign?.responsable.lastname,
                responsable: this.data.campaign?.responsable.name + ' ' + this.data.campaign?.responsable.lastname,
                segment: this.data.segment?.name,
            },
            template: this.data.template,
        } as Report;

        this.reportsService.createReport(params).subscribe({
            next: (response) => {
                if (response.data.url) {
                    Files.open(response.data.url);
                } else {
                    this.invianMessages.error('report.report_not_created');
                }

                this.dialog.close();
            },
            error: (error: HttpErrorResponse) => {
                // In case the report falls due to Gateway Timeout, open the moda
                if (error.status === 504) {
                    this.invianConfirmation
                        .queueReport()
                        .afterClosed()
                        .subscribe((result) => {
                            if (result === 'confirmed') {
                                this.dialog.close();
                                this.router.navigate(['dashboard/reports-log']);
                            }
                        });
                }

                this.loading = false;
                this.emailError = true;
            },
        });
    }

    removeEmail(email: string): void {
        const emailList = this.emailFormGroup.controls['to'].value;
        const index = emailList.indexOf(email);

        if (index >= 0) {
            emailList.splice(index, 1);
            this.emailFormGroup.controls['to'].setValue(emailList);
        }
    }

    public toggleEmail($event: MatSlideToggleChange): void {
        if ($event.checked) {
            this.enableEmail = true;
            this.emailFormGroup.enable();

            this.emailFormGroup.controls['to'].setValidators([Validators.required, Validators.maxLength(100)]);
            this.emailFormGroup.controls['subject'].setValidators([Validators.required]);

            this.emailFormGroup.updateValueAndValidity();
            this.getAdvertiserContacts();
        } else {
            this.enableEmail = false;

            this.emailFormGroup.controls['to'].clearValidators();
            this.emailFormGroup.controls['subject'].clearValidators();

            this.emailFormGroup.disable();
        }
    }

    private getAdvertiserContacts(): void {
        if (!this.data.campaign?.advertiser || this.emailFormGroup.controls['to'].value) return;

        this.contactsService
            .getAdvertiserContacts({
                advertisers: this.data.campaign.advertiser.id,
            })
            .subscribe((response) => {
                this.emailFormGroup.controls['to'].setValue(response.data.map((contact) => contact.email));
            });
    }
}
