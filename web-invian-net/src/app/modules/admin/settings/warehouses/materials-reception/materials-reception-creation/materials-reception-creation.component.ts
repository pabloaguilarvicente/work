/* eslint-disable @typescript-eslint/no-explicit-any */
import { LowerCasePipe, NgClass } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { CampaignsDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/campaigns-distribution.service';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { CampaignsService } from '@modules/admin/cms/campaigns/campaigns.service';
import { TransactionCategory } from '@modules/admin/settings/warehouses/transaction-categories/transaction-categories.model';
import { TransactionsCampaignsService } from '@modules/admin/settings/warehouses/transactions/services/campaigns/campaigns.service';
import {
    TransactionMaterialDetail,
    TransactionMaterialDetailRequest,
} from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.model';
import { TransactionsMaterialsDetailsService } from '@modules/admin/settings/warehouses/transactions/services/materials/materials-details/materials-details.service';
import { TransactionMaterialRequest } from '@modules/admin/settings/warehouses/transactions/services/materials/materials.model';
import { TransactionsMaterialsService } from '@modules/admin/settings/warehouses/transactions/services/materials/materials.service';
import { TransactionsService } from '@modules/admin/settings/warehouses/transactions/services/transactions.service';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Origin } from '@shared/services/integrations/third-party/third-party.model';
import { cloneDeep, set } from 'lodash-es';
import { catchError, concat, Observable } from 'rxjs';

interface DimensionGroupedFaces {
    id: number;
    name: string;
    distributed_faces: number;
}

@Component({
    selector: 'app-materials-reception-creation',
    templateUrl: './materials-reception-creation.component.html',
    imports: [
        NgClass,
        LowerCasePipe,
        MatButtonModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        InvianDatesPipe,
        InvianCallbackPipe,
        InvianUserComponent,
        InvianCreatorUpdaterInfoComponent,
        InvianNumbersPipe,
    ],
})
export class MaterialsReceptionCreationComponent {
    private campaignFacesArts: CampaignFaceArtDates[] = [];
    private transactionsMaterialsDetails: TransactionMaterialDetail[] = [];

    public transactionFormGroup!: FormGroup;
    public transactionCampaignFormGroup!: FormGroup;
    public materialFormControl = new FormControl<number | null>(null, [Validators.required]);
    public artFormControl = new FormControl<number | null>(null, [Validators.required]);
    public transactionMaterialsDetailsFormGroup!: FormGroup;
    public measuresTransactionTypes = new Map<number, { in: number; out: number }>();
    public selectedCampaign?: Campaign;
    public dimensionGroupedFaces?: DimensionGroupedFaces[];
    public materialCount = 0;

    public seriesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name + ' | ' + row?.prefix,
            captions: 'description',
        },
        serviceParams: {
            route: 'series',
            params: {
                fields: ['id', 'name', 'prefix', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
        dataSource: [],
    };

    public warehousesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'code',
        },
        serviceParams: {
            route: 'warehouses',
            params: {
                fields: [],
                contains: { fields: ['name', 'code'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    public transactionTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'in',
                name: 'inbound.label',
            },
            {
                key: 'out',
                name: 'outbound.label',
            },
        ],
    };

    public transactionCategoriesSelectorConfig: SelectorConfig<TransactionCategory | null> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'transactions/categories',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public userSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'user.id',
            avatar: 'avatar_url',
            labels: (row) => `${row.name} ${row.lastname}`,
            captions: 'email',
        },
        serviceParams: {
            route: 'persons',
            params: {
                fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id'],
                contains: { fields: ['fullname', 'email'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public originSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'key',
            labels: 'name',
        },
        dataSource: [
            {
                key: 'internal',
                name: 'internal.label',
            },
            {
                key: 'external',
                name: 'external.label',
            },
        ],
    };

    public campaignsFiltersFormGroups: FormGroup = new FormGroup({
        advertisers: new FormControl<string | null>(null),
    });

    public advertiserConfig: SelectorConfig = {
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

    public campaignsSelectorConfig: SelectorConfig<Campaign | null> = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
            captions: (row) => {
                if (!row?.start_date || !row?.finish_date) return '';

                return `${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })} | ${this.translateService.instant('integrations.' + row.origin)}`;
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
            tooltip: (row: Campaign | null) => {
                if (row?.origin !== Origin.INVIAN) {
                    return this.translateService.instant('campaign.not_from_invian');
                }

                if (!row?.start_date || !row?.finish_date) {
                    return this.translateService.instant('campaign.without_date_range');
                }

                return null;
            },
            disable: (row: Campaign | null) => {
                return row?.origin !== Origin.INVIAN || !row?.start_date || !row?.finish_date;
            },
        },
        serviceParams: {
            route: 'campaigns',
            params: {
                fields: [],
                contains: { fields: ['name', 'contract_code'] },
                sort: { id: SortDirection.DESC },
                custom_status: {
                    scheduled: Dates.format(new Date(), DateFormat.DATE_01),
                    active: Dates.format(new Date(), DateFormat.DATE_01),
                },
            },
        },
    };

    public materialsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'materials',
            params: {
                fields: [],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'art.id',
            labels: (row) => row.art.name + (row.art.media_id ? ` (${row.art.media_id})` : ''),
            captions: (row) => {
                let caption = '';
                if (row?.advertiser?.name) caption += row.advertiser.name;
                if (row?.advertiser?.name && row?.campaign?.name) caption += ' - ';
                if (row?.campaign?.name) caption += row.campaign.name;
                return caption;
            },
            disable: (row) => !this.campaignFacesArts.some((item) => item.art.id === row.art.id),
            tooltip: (row) =>
                !this.campaignFacesArts.some((item) => item.art.id === row.art.id)
                    ? this.translateService.instant('arts.without_face')
                    : '',
            settings: {
                image: { value: 'art.path' },
            },
        },
        serviceParams: {
            route: 'campaigns/arts',
            params: {
                fields: ['id', 'art.id', 'art.media_id', 'art.name', 'art.path', 'advertiser.name', 'campaign.name'],
                contains: { fields: ['art.media_id', 'art.name'] },
                sort: { created_at: SortDirection.DESC },
            },
        },
    };

    public loading = {
        submit: false,
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private translateService: TranslateService,
        private invianMessages: InvianMessagesService,
        private campaignsService: CampaignsService,
        private campaignDistributionService: CampaignsDistributionService,
        private transactionsService: TransactionsService,
        private transactionsCampaignsService: TransactionsCampaignsService,
        private transactionsMaterialsService: TransactionsMaterialsService,
        private transactionsMaterialsDetailsService: TransactionsMaterialsDetailsService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.transactionFormGroup = new FormGroup({
            series_id: new FormControl<number | null>(null, [Validators.required]),
            warehouses_id: new FormControl<number | null>(null, [Validators.required]),
            transactions_type: new FormControl<string | null>(null, [Validators.required]),
            categories_id: new FormControl<number | null>(null, [Validators.required]),
            users_id: new FormControl<number | null>(null, [Validators.nullValidator]),
            description: new FormControl<string | null>(null, [Validators.maxLength(250)]),
        });

        this.transactionCampaignFormGroup = new FormGroup({
            campaigns_id: new FormControl<number | null>(null, [Validators.required]),
            origin: new FormControl<string | null>(null, [Validators.required]),
        });

        this.transactionMaterialsDetailsFormGroup = new FormGroup({});
    }

    private getCampaignDistributions(): void {
        if (!this.transactionCampaignFormGroup.controls['campaigns_id'].value) return;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.transactionCampaignFormGroup.controls['campaigns_id'].value,
        };
        this.campaignDistributionService.getAll(params).subscribe({
            next: (response) => {
                this.campaignFacesArts = response.data.filter((item) => item.face.type_element === 'static');
            },
        });
    }

    private getTransactionsMaterialsDetails(): void {
        if (!this.transactionCampaignFormGroup.controls['campaigns_id'].value) return;

        const params = {
            fields: [],
            sort: { id: SortDirection.DESC },
            paginate: false,
            campaigns: this.transactionCampaignFormGroup.controls['campaigns_id'].value,
        };

        this.transactionsMaterialsDetailsService.getAll(params).subscribe({
            next: (response) => {
                this.transactionsMaterialsDetails = response.data;
            },
        });
    }

    private setGroupedFaces(): void {
        const dimensionGroupedFaces: DimensionGroupedFaces[] = [];

        this.campaignFacesArts.forEach((item) => {
            if (item.art.id !== this.artFormControl.value) return;

            const grouped = dimensionGroupedFaces.find((group: any) => group.id === item.face.measure.id);
            if (grouped) {
                grouped.distributed_faces += 1;
            } else {
                dimensionGroupedFaces.push({
                    id: item.face.measure.id,
                    name: `${item.face.measure.width} x ${item.face.measure.height} ${item.face.measure.unit}`,
                    distributed_faces: 1,
                });
            }
        });

        this.dimensionGroupedFaces = dimensionGroupedFaces;

        this.setMaterialsDetailsFormGroups();
    }

    private setMaterialsDetailsFormGroups(): void {
        if (!this.dimensionGroupedFaces) return;

        this.transactionMaterialsDetailsFormGroup = new FormGroup({});

        this.dimensionGroupedFaces.forEach((item) => {
            const formControl = new FormControl<number | null>(
                { value: null, disabled: item.distributed_faces === 0 },
                [Validators.min(0)]
            );
            this.transactionMaterialsDetailsFormGroup.addControl(item.id.toString(), formControl);
        });

        this.transactionMaterialsDetailsFormGroup.valueChanges.subscribe((values: Record<string, number>) => {
            this.materialCount = Object.values(values).reduce((acc, value) => acc + value, 0);
        });
    }

    private setMeasuresTransactionTypes(): void {
        this.measuresTransactionTypes.clear();

        this.transactionsMaterialsDetails.forEach((item) => {
            if (
                item.warehouse.id !== this.transactionFormGroup.controls['warehouses_id'].value ||
                item.art.id !== this.artFormControl.value
            ) {
                return;
            }

            // Set measures transaction types
            const measure = this.measuresTransactionTypes.get(item.measure.id) || { in: 0, out: 0 };
            measure.in += item.transaction.transactions_type === 'in' ? item.total : 0;
            measure.out += item.transaction.transactions_type === 'out' ? item.total : 0;
            this.measuresTransactionTypes.set(item.measure.id, measure);
        });
    }

    private addTransaction(): void {
        const params = this.transactionFormGroup.value;

        this.transactionsService.create(params).subscribe({
            next: (response) => {
                this.addTransactionCampaign(response.data.id);
            },
            error: () => {
                this.loading.submit = false;

                this.transactionFormGroup.enable();
                this.transactionCampaignFormGroup.enable();
                this.materialFormControl.enable();
                this.artFormControl.enable();
                this.transactionMaterialsDetailsFormGroup.enable();
            },
        });
    }

    private addTransactionCampaign(transactionId: number): void {
        const params = this.transactionCampaignFormGroup.value;
        params.transactions_id = transactionId;

        this.transactionsCampaignsService.create(params).subscribe({
            next: () => {
                this.addTransactionMaterial(transactionId);
            },
            error: () => {
                this.loading.submit = false;

                this.transactionFormGroup.enable();
                this.transactionCampaignFormGroup.enable();
                this.materialFormControl.enable();
                this.artFormControl.enable();
                this.transactionMaterialsDetailsFormGroup.enable();
            },
        });
    }

    private addTransactionMaterial(transactionId: number): void {
        if (!this.materialFormControl.value) return;

        const params: TransactionMaterialRequest = {
            transactions_id: transactionId,
            materials_id: this.materialFormControl.value,
            description: null,
        };

        this.transactionsMaterialsService.create(params).subscribe({
            next: (response) => {
                this.addTransactionMaterialsDetails(response.data.id);
            },
            error: () => {
                this.loading.submit = false;

                this.transactionFormGroup.enable();
                this.transactionCampaignFormGroup.enable();
                this.materialFormControl.enable();
                this.artFormControl.enable();
                this.transactionMaterialsDetailsFormGroup.enable();
            },
        });
    }

    private addTransactionMaterialsDetails(transactionMaterialsId: number): void {
        const params = this.transactionMaterialsDetailsFormGroup.value;

        const observables: Observable<ResponseI<TransactionMaterialDetail & Timestamps>>[] = [];
        const errors: HttpErrorResponse[] = [];

        Object.keys(params).forEach((key) => {
            const value = params[key];

            if (!value || !this.artFormControl.value) return;

            const data: TransactionMaterialDetailRequest = {
                transactions_materials_id: transactionMaterialsId,
                arts_id: this.artFormControl.value,
                measures_id: Number(key),
                total: value,
            };

            observables.push(
                this.transactionsMaterialsDetailsService.create(data).pipe(
                    catchError((error: HttpErrorResponse) => {
                        errors.push(error);
                        return [];
                    })
                )
            );
        });

        if (observables.length === 0) return;

        concat(...observables).subscribe({
            complete: () => {
                if (errors.length > 0) {
                    this.invianMessages.error('transactions.error');
                } else {
                    this.invianMessages.success('transactions.success');
                }

                this.router.navigate(['settings/warehouses/materials-reception']);
            },
        });
    }

    // --------------------------------------------------------------------------------------------
    // @ Public methods
    // --------------------------------------------------------------------------------------------

    public advertiserSelectionChange(): void {
        set(
            this.campaignsSelectorConfig,
            'serviceParams.params.advertisers',
            this.campaignsFiltersFormGroups.controls['advertisers'].value
        );

        this.campaignsSelectorConfig.serviceParams = cloneDeep(this.campaignsSelectorConfig.serviceParams);

        this.transactionCampaignFormGroup.controls['campaigns_id'].reset();
    }

    public onRangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            set(this.campaignsSelectorConfig, 'serviceParams.params.ranges', null);
        } else {
            set(this.campaignsSelectorConfig, 'serviceParams.params.ranges', {
                start: Dates.format(value.start, DateFormat.DATETIME_01),
                end: Dates.format(value.end, DateFormat.DATETIME_01),
            });
        }

        this.campaignsSelectorConfig.serviceParams = cloneDeep(this.campaignsSelectorConfig.serviceParams);

        this.transactionCampaignFormGroup.controls['campaigns_id'].reset();
    }

    public campaignSelectionChange(value: Campaign): void {
        this.selectedCampaign = value;

        this.artFormControl.reset();
        set(this.artsSelectorConfig, 'serviceParams.params.campaigns', value.id);
        this.artsSelectorConfig.serviceParams = cloneDeep(this.artsSelectorConfig.serviceParams);

        this.getCampaignDistributions();
        this.getTransactionsMaterialsDetails();
    }

    public getTimeInDays(start: string, end: string): string {
        return Duration.convertRangeToReadableTime(start, end, 1);
    }

    public getCreatorUpdater(value: Campaign): CreatorUpdaterMap {
        return {
            creator: {
                id: value.created_by,
                date: value.created_at,
            },
            updater: {
                id: value.updated_by,
                date: value.updated_at,
            },
        };
    }

    public warehouseSelectionChange(): void {
        this.setMeasuresTransactionTypes();
    }

    public artSelectionChange(): void {
        this.setGroupedFaces();
        this.setMeasuresTransactionTypes();
    }

    public cancel(): void {
        this.router.navigate(['settings/warehouses/materials-reception']);
    }

    public submit(): void {
        if (
            this.loading.submit ||
            this.transactionFormGroup.invalid ||
            this.transactionCampaignFormGroup.invalid ||
            this.materialFormControl.invalid ||
            this.artFormControl.invalid ||
            this.transactionMaterialsDetailsFormGroup.invalid
        )
            return;

        this.loading.submit = true;

        this.transactionFormGroup.disable();
        this.transactionCampaignFormGroup.disable();
        this.materialFormControl.disable();
        this.artFormControl.disable();
        this.transactionMaterialsDetailsFormGroup.disable();

        this.addTransaction();
    }
}
