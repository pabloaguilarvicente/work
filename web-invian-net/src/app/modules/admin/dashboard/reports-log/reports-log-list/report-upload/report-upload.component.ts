/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, allTypes } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { get } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'app-report-upload',
    templateUrl: './report-upload.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatIconModule,
        TranslateModule,
        InvianFileTypePipe,
        InvianFileSizesPipe,
        InvianFileDecorationPipe,
        InvianUploadComponent,
        InvianMediaFilesComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class ReportUploadComponent {
    public allowedTypes: string[] = [...allTypes];
    public file?: File | null;
    public formGroup: FormGroup;
    public loading = false;
    public resetUpload = new Subject<void>();

    public settingsCampaignFilter: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row?.contract_code})` : ''),
            captions: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return '';

                return `${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })} | ${this.translateService.instant('integrations.' + row.origin)}`;
            },
            status: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return null;

                const today = new Date();
                const start = new Date(row.start_date + DateFormat.START_HOUR);
                const end = new Date(row.finish_date + DateFormat.END_HOUR);

                if (today > end) {
                    return 'gray';
                }

                if (today > start && today < end) {
                    return 'success';
                }

                return 'slate';
            },
            tooltip: (row: Campaign | null) =>
                !row?.start_date || !row?.finish_date
                    ? this.translateService.instant('campaign.without_date_range')
                    : null,
            disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
        },
        serviceParams: {
            route: 'campaigns',
            params: {
                fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date', 'origin'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private translateService: TranslateService,
        @Inject(MAT_DIALOG_DATA) public data: any,
        private matDialogRef: MatDialogRef<ReportUploadComponent>,
        private invianConfirmation: InvianConfirmationService,
        private campaignsService: CampaignsService
    ) {
        this.formGroup = new FormGroup({
            id: new FormControl(get(data, 'report.id', null)),
            name: new FormControl(get(data, 'report.name', null) || '', [
                data?.report ? Validators.required : Validators.nullValidator,
            ]),
            campaign: new FormControl(null, [Validators.required]),
            path: new FormControl(''),
            size: new FormControl(''),
            type: new FormControl(''),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private editReportLog(): void {
        this.loading = true;
        this.formGroup?.disable();
        const data = {
            name: this.formGroup!.controls['name']?.value || Files.getFilename(this.data?.report?.url),
        };
        this.campaignsService.editReportLog(this.data?.report?.id, data).subscribe({
            next: () => {
                this.matDialogRef.close(true);
            },
            error: (error) => {
                console.warn(error.error?.message || error.message);
                this.loading = false;
                this.formGroup?.enable();
            },
        });
    }

    private uploadReport(): void {
        this.loading = true;
        this.formGroup?.disable();
        const formData = new FormData();
        formData.append('file', this.file!);
        formData.append('captured_at', Dates.format(new Date(), DateFormat.DATETIME_01));
        formData.append('campaign_id', this.formGroup!.controls['campaign']?.value);
        formData.append('name', this.formGroup!.controls['name']?.value || Files.getFilename(this.file!.name));

        this.campaignsService.uploadReport(formData).subscribe({
            next: () => {
                this.matDialogRef.close(true);
            },
            error: (error) => {
                console.warn(error.error?.message || error.message);
                this.loading = false;
                this.formGroup?.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onCancel(): void {
        this.matDialogRef.close();
    }

    public onDeleteRow(): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.file = null;
                }
            });
    }

    public onFileChange(files: File[]): void {
        const filesUploaded = files;
        if (filesUploaded.length === 0) return;

        const reader = new FileReader();
        reader.readAsDataURL(files[0]);
        reader.onload = () => {
            this.formGroup.get('path')?.setValue(reader.result as string);
            this.formGroup.get('size')?.setValue(files[0].size);
            this.formGroup.get('type')?.setValue(files[0].type);
            this.formGroup.get('name')?.setValue(Files.getFilename(files[0].name));
            this.file = files[0];
        };
    }

    public onSave(): void {
        if (this.data?.report) {
            this.editReportLog();
        } else {
            this.uploadReport();
        }
    }
}
