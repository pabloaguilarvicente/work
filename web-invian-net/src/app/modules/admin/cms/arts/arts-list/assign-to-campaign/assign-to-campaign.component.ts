/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { CampaignsArtsService } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

interface ArtsDialogData {
    art?: Art;
    arts?: Art[];
}

@Component({
    selector: 'app-assign-to-campaign',
    templateUrl: './assign-to-campaign.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class AssignToCampaignDialogComponent implements OnInit {
    public formGroup!: FormGroup;
    public loading = false;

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

    public campaignSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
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
                    : !this.getIsSameOrigin(row)
                      ? this.translateService.instant('campaign.different_origin')
                      : null,
            disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date || !this.getIsSameOrigin(row),
        },
        serviceParams: {
            route: 'campaigns',
            params: {
                fields: ['id', 'name', 'contract_code', 'start_date', 'finish_date', 'origin'],
                contains: { fields: ['name', 'contract_code'] },
                sort: { id: SortDirection.DESC },
                advertisers: undefined,
                custom_status: {
                    scheduled: Dates.format(new Date(), DateFormat.DATE_01),
                    active: Dates.format(new Date(), DateFormat.DATE_01),
                },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: ArtsDialogData,
        private matDialogRef: MatDialogRef<AssignToCampaignDialogComponent>,
        private translateService: TranslateService,
        private campaignsArtsService: CampaignsArtsService
    ) {}

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            advertiser: new FormControl<number | null>(null),
            campaign: new FormControl<number | null>(null, [Validators.required]),
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getIsSameOrigin(campaign: any): boolean {
        if (this.data.art) {
            return this.data.art.origin === campaign.origin;
        } else if (this.data.arts) {
            return this.data.arts.every((art: Art) => art.origin === campaign.origin);
        }

        return false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onAdvertiserChange(): void {
        this.formGroup.controls['campaign'].setValue(null);
        this.formGroup.controls['campaign'].enable();

        this.campaignSelectorConfig = cloneDeep(
            set(
                this.campaignSelectorConfig,
                'serviceParams.params.advertisers',
                this.formGroup.controls['advertiser'].value
            )
        );
    }

    public cancel(): void {
        this.matDialogRef.close();
    }

    public save(): void {
        const body = [];

        if (this.data.art) {
            body.push({
                arts_id: this.data.art.id,
                campaigns_id: this.formGroup.controls['campaign'].value,
            });
        } else if (this.data.arts) {
            this.data.arts.forEach((art: Art) => {
                body.push({
                    arts_id: art.id,
                    campaigns_id: this.formGroup.controls['campaign'].value,
                });
            });
        }

        this.loading = true;
        this.formGroup.disable();

        this.campaignsArtsService.create(body).subscribe({
            next: () => {
                this.loading = false;
                this.matDialogRef.close(true);
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
            },
        });
    }
}
