import { Component, EventEmitter, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { REPORT_REFERENCES } from '@invian/components/export/export.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { DateFormat, DateRange } from '@invian/pipes/dates/dates.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { FILTERS_NAMES, Filters, INPUT_SELECTS_CONFIGS } from '@modules/admin/cms/reports/reports.model';
import { ReportsService } from '@modules/admin/cms/reports/reports.service';
import { Template } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { QueryParams } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { cloneDeep, isNil, set } from 'lodash-es';
import { catchError, concat } from 'rxjs';

const ALLOWED_FILTERS = [
    FILTERS_NAMES.template,
    FILTERS_NAMES.advertiser,
    FILTERS_NAMES.campaign,
    FILTERS_NAMES.ranges,
    FILTERS_NAMES.facesAssigned,
];

@Component({
    selector: 'app-reports-filters',
    templateUrl: './reports-filters.component.html',
    imports: [InvianFilterSimpleMenusComponent, InvianFilterDateComponent],
})
export class ReportsFiltersComponent implements OnInit {
    public config = INPUT_SELECTS_CONFIGS();
    public filtersNames = FILTERS_NAMES;
    public formGroup!: FormGroup;

    public loading = {
        templates: false,
    };

    @Output() selectionChange = new EventEmitter<Filters>();

    /**
     * Constructor
     */
    constructor(
        private templatesService: TemplatesService,
        private reportsService: ReportsService,
        private profileService: ProfileService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getTemplates();
    }

    // --------------------------------------------------------------------------------------------
    // Private methods
    // --------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            [FILTERS_NAMES.template]: new FormControl(null, [Validators.required]),
            [FILTERS_NAMES.advertiser]: new FormControl(null),
            [FILTERS_NAMES.campaign]: new FormControl(null),
            [FILTERS_NAMES.ranges]: new FormGroup({
                start: new FormControl(new Date()),
                end: new FormControl(new Date()),
            }),
            [FILTERS_NAMES.facesAssigned]: new FormControl(true),
        });
    }

    private getTemplates(): void {
        this.loading.templates = true;
        this.formGroup.controls[FILTERS_NAMES.template].disable();

        const observables = [];
        const templates: Template[] = [];

        observables.push(
            this.getAllTemplatesService({
                references: [
                    REPORT_REFERENCES.SMART_PLAYER_PLAYLOG_PDF,
                    REPORT_REFERENCES.SMART_PLAYER_PLAYLOG_PDF_02,
                    REPORT_REFERENCES.SMART_PLAYER_PLAYLOG_XLSX,
                ],
                is_public: true,
                paginate: false,
            })
        );

        observables.push(
            this.getAllTemplatesService({
                references: [`smart_player.custom_01.${this.profileService.profile.client?.id}.playlog.xlsx`],
                is_public: false,
                paginate: false,
            })
        );

        concat(...observables).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    templates.push(...response.data);
                }
            },
            complete: () => {
                this.config[FILTERS_NAMES.template].dataSource = templates;
                this.formGroup.controls[FILTERS_NAMES.template].enable();
                this.loading.templates = false;
            },
        });
    }

    private getAllTemplatesService(params: QueryParams) {
        return this.templatesService.all(params).pipe(catchError(() => []));
    }

    // --------------------------------------------------------------------------------------------
    // Public methods
    // --------------------------------------------------------------------------------------------

    public facesSelectionChange(): void {
        this.emitChanges();
    }

    public templateSelectionChange(data: Template): void {
        this.reportsService.template = data;

        this.emitChanges();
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

        this.emitChanges();
    }

    public campaignSelectionChange(data: Campaign | null): void {
        this.reportsService.campaign = data;

        // If campaign is selected, we need to update the range dates select
        if (data && data.start_date && data.finish_date) {
            const ranges = {
                start: new Date(data.start_date + DateFormat.START_HOUR),
                end: new Date(data.finish_date + DateFormat.START_HOUR),
            };

            this.formGroup.get(FILTERS_NAMES.ranges)?.patchValue(ranges);
        }

        this.emitChanges();
    }

    public onRangeDatesChange(value: DateRange<Date>): void {
        const ranges = {
            start: value.start,
            end: value.end,
        };

        this.formGroup.get(FILTERS_NAMES.ranges)?.patchValue(ranges);

        this.emitChanges();
    }

    public emitChanges(): void {
        if (this.formGroup.invalid) return;

        const filters = {} as Filters;

        for (const [key, value] of Object.entries(this.formGroup.value)) {
            if (ALLOWED_FILTERS.includes(key as FILTERS_NAMES) && !isNil(value)) {
                set(filters, key, value);
            }
        }

        this.selectionChange.emit(filters);
    }
}
