import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { typeImage, typeVideo } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PopLicence } from '@modules/admin/apps/pop/settings/licences/licences.model';
import { ProofGeneralService } from '@modules/admin/apps/pop_old/proofs/general/proof-general.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'pop-v1-general-with-campaign',
    templateUrl: './with-campaign.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatDialogModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
        InvianUploadComponent,
    ],
})
export class WithCampaignComponent {
    public instructionsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        serviceParams: {
            route: 'instructions',
            params: {
                fields: ['id', 'name', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'art.id',
            labels: (row) => row.art.name + (row.art.media_id ? ` (${row.art.media_id})` : ''),
            settings: {
                image: { value: 'art.path' },
            },
        },
        serviceParams: undefined,
    };

    public advertiserSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row: Advertiser | null) => {
                if (row?.is_agency) {
                    return this.translateService.instant('agency.media');
                } else {
                    return row?.agency
                        ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                        : this.translateService.instant('advertiser.label');
                }
            },
            settings: {
                image: {
                    value: 'icon_url',
                    hidden: (row: Advertiser | null) => !row?.icon_url,
                },
                icon: {
                    value: (row: Advertiser | null) =>
                        row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                    hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                },
            },
            tooltip: (row: Advertiser | null) =>
                !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
            disable: (row: Advertiser | null) => !row?.enabled,
        },
        serviceParams: {
            route: 'advertisers',
            params: {
                fields: ['id', 'name', 'icon_url', 'is_agency', 'agency', 'enabled'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: true,
                type: 'all',
            },
        },
    };

    public campaignsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
            captions: (row) => {
                if (!row?.start_date || !row?.finish_date) return '';

                return `${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })} `;
            },
            status: (row) => {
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
            tooltip: (row) =>
                !row?.start_date || !row?.finish_date
                    ? this.translateService.instant('campaign.without_date_range')
                    : null,
            disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
        },
        serviceParams: undefined,
    };

    public allowedTypes: string[] = [...typeImage, ...typeVideo];

    public licencesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'unit.name',
            captions: 'unit.face.type.name',
        },
        serviceParams: undefined,
    };

    public formGroup: FormGroup;

    public file: File | null = null;
    private selectedLicence: PopLicence | null = null;

    constructor(
        private router: Router,
        private translateService: TranslateService,
        private proofGeneralService: ProofGeneralService,
        private invianMessages: InvianMessagesService
    ) {
        this.formGroup = new FormGroup({
            instructions_id: new FormControl('', [Validators.required]),
            advertisers_id: new FormControl('', [Validators.required]),
            campaigns_id: new FormControl('', [Validators.required]),
            licences_id: new FormControl('', [Validators.required]),
            arts_id: new FormControl('', [Validators.required]),
        });
    }

    public onAdvertiserChange(advertiser: Advertiser | null): void {
        if (!advertiser) {
            this.formGroup.get('campaigns_id')?.reset();
            this.formGroup.get('licences_id')?.reset();
            this.formGroup.get('arts_id')?.reset();
            return;
        }

        this.formGroup.get('campaigns_id')?.enable();
        this.campaignsSelectorConfig = cloneDeep(
            set(this.campaignsSelectorConfig, 'serviceParams', {
                route: 'campaigns',
                params: {
                    fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date'],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                    advertisers: advertiser.id,
                },
            })
        );
    }

    public onCampaignChange(campaign: Campaign | null): void {
        if (!campaign) {
            this.formGroup.get('licences_id')?.reset();
            this.formGroup.get('arts_id')?.reset();
            return;
        }

        this.formGroup.get('licences_id')?.enable();
        this.licencesSelectorConfig = cloneDeep(
            set(this.licencesSelectorConfig, 'serviceParams', {
                route: 'pop/licences',
                params: {
                    fields: ['id', 'unit'],
                    contains: { fields: ['unit.name', 'unit.face.type.name'] },
                    sort: { name: SortDirection.ASC },
                    campaign: campaign.id,
                },
            })
        );

        this.formGroup.get('arts_id')?.enable();
        this.artsSelectorConfig = cloneDeep(
            set(this.artsSelectorConfig, 'serviceParams', {
                route: 'campaigns/arts',
                params: {
                    fields: ['id', 'art'],
                    contains: { fields: ['art.name', 'art.media_id'] },
                    sort: { name: SortDirection.ASC },
                    campaigns: [campaign.id],
                },
            })
        );
    }

    public onLicenceChange(licence: PopLicence | null): void {
        this.selectedLicence = licence;
    }

    public onCancel(): void {
        this.router.navigate(['apps/pop_v1/proofs/general']);
    }

    public onSave(): void {
        if (!this.file || !this.selectedLicence) return;
        const formData = new FormData();
        formData.append('file', this.file as Blob);
        formData.append('instructions_id', this.formGroup.get('instructions_id')?.value);
        formData.append('units_faces_id', this.selectedLicence.unit.face.id + '');
        formData.append('units_id', this.selectedLicence?.unit.id + '');
        formData.append('arts_id', this.formGroup.get('arts_id')?.value);
        formData.append('licences_id', this.formGroup.get('licences_id')?.value);
        formData.append('captured_at', Dates.format(new Date(), DateFormat.DATETIME_01));

        this.formGroup.disable();

        this.proofGeneralService.uploadPopProof(formData).subscribe((response) => {
            this.formGroup.enable();
            this.router.navigate(['apps/pop_v1/proofs/general']);
            this.invianMessages.success(response.message);
        });
    }

    public onFileChange(files: File[]): void {
        this.file = files[0];
    }
}
