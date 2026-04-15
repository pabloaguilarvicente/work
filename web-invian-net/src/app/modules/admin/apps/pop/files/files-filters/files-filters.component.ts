import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { FastDateFilter } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import {
    FILTERS_NAMES,
    Filters,
    INFORMATION_TYPES,
    INPUT_SELECTS_CONFIGS,
} from '@modules/admin/apps/pop/files/files.model';
import { FilesService } from '@modules/admin/apps/pop/files/files.service';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TranslateModule } from '@ngx-translate/core';
import { cloneFormGroup } from '@shared/functions/form-utils';
import { cloneDeep, set } from 'lodash-es';

const ALLOWED_FILTERS = [
    FILTERS_NAMES.template,
    FILTERS_NAMES.information_type,
    FILTERS_NAMES.advertiser,
    FILTERS_NAMES.campaign,
    FILTERS_NAMES.arts,
    FILTERS_NAMES.range,
    FILTERS_NAMES.licences,
    FILTERS_NAMES.users,
    FILTERS_NAMES.hours,
    FILTERS_NAMES.columns,
    FILTERS_NAMES.cities,
    FILTERS_NAMES.unit_types,
    FILTERS_NAMES.face_element_types,
    FILTERS_NAMES.face_types,
];

@Component({
    selector: 'pop-files-filters',
    templateUrl: 'files-filters.component.html',
    imports: [
        MatTooltipModule,
        TranslateModule,
        InvianFilterSimpleMenusComponent,
        InvianFilterOptionMenusComponent,
        InvianFilterDateComponent,
    ],
})
export class FilesFiltersComponent {
    @ViewChild('menuTriger') menuTrigger!: MatMenuTrigger;
    @ViewChild(InvianFilterDateComponent) filterDateComponent!: InvianFilterDateComponent;

    public config = INPUT_SELECTS_CONFIGS();
    public filtersNames = FILTERS_NAMES;
    public formGroup!: FormGroup;
    public advancedFormGroup!: FormGroup;
    public dateRangeFormGroup!: FormGroup;

    public filterColumns = [
        this.config[FILTERS_NAMES.face_element_types],
        this.config[FILTERS_NAMES.unit_types],
        this.config[FILTERS_NAMES.face_types],
        this.config[FILTERS_NAMES.cities],
        this.config[FILTERS_NAMES.licences],
        this.config[FILTERS_NAMES.users],
        this.config[FILTERS_NAMES.hours],
        this.config[FILTERS_NAMES.columns],
    ] as FilterColumns[];

    @Output() selectionChange = new EventEmitter<Filters>();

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
            [FILTERS_NAMES.face_element_types]: null,
            [FILTERS_NAMES.unit_types]: null,
            [FILTERS_NAMES.face_types]: null,
            [FILTERS_NAMES.cities]: null,
            [FILTERS_NAMES.licences]: null,
            [FILTERS_NAMES.users]: null,
            [FILTERS_NAMES.hours]: null,
            [FILTERS_NAMES.columns]: [6],
        });

        this.dateRangeFormGroup = this.formBuilder.group({
            start: new Date(),
            end: new Date(),
        });
    }

    private resetFilterDateComponent(range: { start: Date; end: Date }): void {
        const component = this.filterDateComponent;
        if (!component || !component['formGroup']) return;

        const fg = component['formGroup'];

        // Resetear controles relacionados
        fg.controls['periods']?.reset();
        fg.controls['segments']?.reset();
        fg.controls['segments']?.disable();
        fg.controls['fastDate']?.reset();

        // Limpiar propiedades internas
        component['selectedPeriod'] = null;
        component['selectedSegment'] = null;
        component['fastDateSelected'] = null;
        component['currentSegment'] = undefined;
        component['currentFastDate'] = undefined;

        // Actualizar el rango de fechas
        fg.controls['start'].setValue(range.start);
        fg.controls['end'].setValue(range.end);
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

        // If campaign is selected, we need to update the licences select
        set(
            this.config[FILTERS_NAMES.licences],
            'serviceParams.params.campaign',
            this.formGroup.controls[FILTERS_NAMES.campaign].value
        );

        this.config[FILTERS_NAMES.licences].serviceParams = cloneDeep(
            this.config[FILTERS_NAMES.licences].serviceParams
        );

        this.advancedFormGroup.controls[FILTERS_NAMES.licences].setValue(null);
        this.advancedFormGroup = cloneFormGroup(this.advancedFormGroup);

        // If campaign is selected, we need to update the range dates select
        if (data && data.start_date && data.finish_date) {
            const range = {
                start: new Date(data.start_date + DateFormat.START_HOUR),
                end: new Date(data.finish_date + DateFormat.START_HOUR),
            };

            this.dateRangeFormGroup.patchValue(range);

            this.formGroup.controls['start'].setValue(range.start);
            this.formGroup.controls['end'].setValue(range.end);

            // Limpiar el componente de filtro de fecha si existe
            this.resetFilterDateComponent(range);
        }

        this.accept();
    }

    public onRangeDatesChange(data: FastDateFilter<Date>): void {
        if (!data.range) return;

        this.formGroup.controls[FILTERS_NAMES.start].setValue(data.range.start);
        this.formGroup.controls[FILTERS_NAMES.end].setValue(data.range.end);

        this.dateRangeFormGroup.patchValue({
            start: data.range.start,
            end: data.range.end,
        });

        this.accept();
    }

    public accept(): void {
        if (this.formGroup.invalid) return;

        const filters = {} as Filters;

        for (const [key, value] of Object.entries(this.formGroup.value)) {
            if (ALLOWED_FILTERS.includes(key as FILTERS_NAMES) && value) {
                set(filters, key, value);
            }
        }

        for (const [key, value] of Object.entries(this.advancedFormGroup.value)) {
            if (ALLOWED_FILTERS.includes(key as FILTERS_NAMES) && value) {
                set(filters, key, value);
            }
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
