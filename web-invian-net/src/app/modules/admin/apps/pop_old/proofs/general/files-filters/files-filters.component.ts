/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, EventEmitter, inject, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { Filters, FILTERS_NAMES, INFORMATION_TYPES } from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, get, set } from 'lodash-es';

export const SELECT_CONFIGS = () => {
    const translateService = inject(TranslateService);

    return {
        [FILTERS_NAMES.template]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row: any) => `${translateService.instant('instructions.label')}: ${row.instructions}`,
                settings: {
                    image: {
                        value: 'options.preview_images[0].path',
                        hidden: (row: Template | null) => !get(row, 'options.preview_images[0].path'),
                    },
                },
            },
            serviceParams: {
                route: 'templates',
                params: {
                    fields: ['id', 'name', 'reference', 'file_types', 'options', 'instructions'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    default: true,
                },
            },
        },
        [FILTERS_NAMES.information_type]: {
            multiple: false,
            fieldConfig: {
                value: 'key',
                labels: 'value',
            },
            dataSource: [
                {
                    key: INFORMATION_TYPES.grouped.key,
                    value: INFORMATION_TYPES.grouped.value,
                },
                {
                    key: INFORMATION_TYPES.ungrouped.key,
                    value: INFORMATION_TYPES.ungrouped.value,
                },
            ],
        },
        [FILTERS_NAMES.advertiser]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: (row: Advertiser | null) => {
                    if (row?.is_agency) {
                        return translateService.instant('agency.media');
                    } else {
                        return row?.agency
                            ? translateService.instant('by.label') + ' ' + row.agency?.name
                            : translateService.instant('advertiser.label');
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
                    !row?.enabled ? translateService.instant('advertiser.disabled.label') : null,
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
        },
        [FILTERS_NAMES.campaign]: {
            multiple: false,
            fieldConfig: {
                value: 'id',
                labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
                captions: (row: Campaign | null) => {
                    if (!row?.start_date || !row?.finish_date) return '';

                    return `${Dates.formatRange({
                        start: new Date(row.start_date + DateFormat.START_HOUR),
                        end: new Date(row.finish_date + DateFormat.END_HOUR),
                    })} `;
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
                        ? translateService.instant('campaign.without_date_range')
                        : null,
                disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
            },
            serviceParams: {
                route: 'campaigns',
                params: {
                    fields: [
                        'id',
                        'name',
                        'description',
                        'contract_code',
                        'start_date',
                        'finish_date',
                        'operation',
                        'advertiser',
                        'responsable',
                    ],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                },
            },
        },
        [FILTERS_NAMES.arts]: {
            multiple: true,
            fieldConfig: {
                value: 'art.id',
                labels: (row: any) => row.art?.name + (row.art?.media_id ? ` (${row.art.media_id})` : ''),
                captions: (row: any) => translateService.instant(row.art?.type + '.label'),
                settings: {
                    image: { value: 'art.path' },
                },
            },
            serviceParams: {
                route: 'campaigns/arts',
                params: {
                    fields: ['art.id', 'art.name', 'art.media_id', 'art.type', 'art.path'],
                    contains: { fields: ['art.name', 'art.media_id'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        [FILTERS_NAMES.users]: {
            type: 'fast',
            filter: FILTERS_NAMES.users,
            label: 'user.label',
            cleanable: true,
            multiple: true,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: (row: any) => `${row.person.name} ${row.person.lastname}`,
                avatar: 'person.avatar_url',
            },
            serviceParams: {
                route: 'persons/users',
                params: {
                    fields: ['id', 'person.name', 'person.lastname', 'person.avatar_url'],
                    contains: { fields: ['person.name', 'person.lastname'] },
                    sort: { name: SortDirection.ASC },
                },
            },
        },
        cities_id: {
            type: 'fast',
            filter: 'cities_id',
            label: 'city.label',
            cleanable: true,
            multiple: false,
            searchable: true,
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            serviceParams: {
                route: 'l10n/cities',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    paginate: false,
                },
            },
        },
    };
};

@Component({
    selector: 'pop-v1-files-filters',
    templateUrl: 'files-filters.component.html',
    imports: [
        MatTooltipModule,
        TranslateModule,
        InvianFilterSimpleMenusComponent,
        InvianFilterDateComponent,
        InvianFilterOptionMenusComponent,
    ],
})
export class FilesFiltersComponent {
    @ViewChild('menuTriger') menuTrigger!: MatMenuTrigger;

    public config = SELECT_CONFIGS();
    public filtersNames = FILTERS_NAMES;
    public formGroup!: FormGroup;
    public advancedFormGroup!: FormGroup;
    public dateRangeFormGroup!: FormGroup;

    public filterColumns = [this.config['users'], this.config['cities_id']] as FilterColumns[];

    @Output() selectionChange = new EventEmitter<Filters>();
    @Output() campaignChange = new EventEmitter<Campaign | null>();

    /**
     * Constructor
     */
    constructor(
        private formBuilder: FormBuilder,
        private filesService: FilesService
    ) {
        this.formInit();
    }

    // --------------------------------------------------------------------------------------------
    // Private methods
    // --------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = this.formBuilder.group({
            [FILTERS_NAMES.template]: [null, [Validators.required]],
            [FILTERS_NAMES.information_type]: [INFORMATION_TYPES.grouped.key, [Validators.required]],
            [FILTERS_NAMES.advertiser]: null,
            [FILTERS_NAMES.campaign]: null,
            [FILTERS_NAMES.arts]: null,
            [FILTERS_NAMES.start]: [new Date(), [Validators.required]],
            [FILTERS_NAMES.end]: [new Date(), [Validators.required]],
        });

        this.advancedFormGroup = this.formBuilder.group({
            users: null,
            cities_id: null,
        });

        this.dateRangeFormGroup = this.formBuilder.group({
            start: new Date(),
            end: new Date(),
        });
    }

    // --------------------------------------------------------------------------------------------
    // Public methods
    // --------------------------------------------------------------------------------------------

    public templateSelectionChange(data: Template): void {
        this.filesService.template = data;
        this.accept();
    }

    public advertiserSelectionChange(): void {
        set(
            this.config[FILTERS_NAMES.campaign],
            'serviceParams.params.advertisers',
            this.formGroup.controls[FILTERS_NAMES.advertiser].value
        );

        this.config[FILTERS_NAMES.campaign].serviceParams = cloneDeep(
            this.config[FILTERS_NAMES.campaign].serviceParams
        );

        this.formGroup.controls[FILTERS_NAMES.campaign].setValue(null);

        this.accept();
    }

    public campaignSelectionChange(data: Campaign | null): void {
        this.campaignChange.emit(data);
        this.filesService.campaign = data;

        // If campaign is selected, we need to update the arts select
        if (this.formGroup.controls[FILTERS_NAMES.campaign].value) {
            set(
                this.config[FILTERS_NAMES.arts],
                'serviceParams.params.campaigns',
                this.formGroup.controls[FILTERS_NAMES.campaign].value
            );

            this.config[FILTERS_NAMES.arts].serviceParams = cloneDeep(this.config[FILTERS_NAMES.arts].serviceParams);
        }

        this.formGroup.controls[FILTERS_NAMES.arts].setValue([]);

        this.advancedFormGroup = cloneDeep(this.advancedFormGroup);

        // If campaign is selected, we need to update the range dates select
        if (data && data.start_date && data.finish_date) {
            const range = {
                start: new Date(data.start_date + DateFormat.START_HOUR),
                end: new Date(data.finish_date + DateFormat.START_HOUR),
            };

            this.dateRangeFormGroup.patchValue(range);

            this.formGroup.controls['start'].setValue(range.start);
            this.formGroup.controls['end'].setValue(range.end);
        }

        this.accept();
    }

    public onRangeDatesChange(value: DateRange<Date>): void {
        this.formGroup.controls[FILTERS_NAMES.start].setValue(value.start);
        this.formGroup.controls[FILTERS_NAMES.end].setValue(value.end);

        this.accept();
    }

    public accept(): void {
        if (this.formGroup.invalid) return;

        const filters = {} as Filters;

        for (const [key, value] of Object.entries(this.formGroup.value)) {
            set(filters, key, value);
        }

        for (const [key, value] of Object.entries(this.advancedFormGroup.value)) {
            set(filters, key, value);
        }

        const range = [
            Dates.format(this.formGroup.controls['start'].value, DateFormat.DATE_01),
            Dates.format(this.formGroup.controls['end'].value, DateFormat.DATE_01),
        ];

        set(filters, FILTERS_NAMES.start, range[0]);
        set(filters, FILTERS_NAMES.end, range[1]);

        this.selectionChange.emit(filters);
    }
}
