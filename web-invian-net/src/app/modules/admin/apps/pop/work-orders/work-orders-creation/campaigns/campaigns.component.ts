import { LowerCasePipe } from '@angular/common';
import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'pop-wo-campaigns',
    templateUrl: './campaigns.component.html',
    imports: [
        ReactiveFormsModule,
        MatButtonModule,
        MatTooltipModule,
        TranslateModule,
        LowerCasePipe,
        InvianCallbackPipe,
        InvianDatesPipe,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        InvianFormSelectFieldComponent,
        InvianUserComponent,
        InvianCreatorUpdaterInfoComponent,
        InvianNumbersPipe,
    ],
})
export class CampaignsComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    @Input() campaignControl!: AbstractControl<number | null>;
    @Output() next = new EventEmitter<void>();
    @Output() campaignSelected = new EventEmitter<Campaign>();

    public selectedCampaign?: Campaign;
    public campaignsFiltersFormGroups!: FormGroup;
    public operationTypeConfig!: SelectorConfig;
    public campaignsSelectorConfig!: SelectorConfig<Campaign | null>;

    public get campaignFormControl(): FormControl<number | null> {
        return this.campaignControl as FormControl<number | null>;
    }

    /**
     * Constructor
     */
    constructor(private translateService: TranslateService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.initFilters();
        this.initConfigs();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initFilters(): void {
        this.campaignsFiltersFormGroups = new FormGroup({
            operation_types: new FormControl<string | null>(null),
            ranges: new FormControl<DateRange<string> | null>(null),
        });
    }

    private initConfigs(): void {
        this.operationTypeConfig = {
            fieldConfig: {
                value: 'id',
                labels: 'name',
                captions: 'description',
            },
            serviceParams: {
                route: 'types/operations',
                params: {
                    fields: ['id', 'name', 'description'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        };

        this.campaignsSelectorConfig = {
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
                    if (row?.total.faces_digital === 0 && row?.total.faces_static === 0) {
                        return this.translateService.instant('campaign.without_faces');
                    }

                    if (row?.total.arts === 0) {
                        return this.translateService.instant('campaign.without_arts');
                    }

                    return null;
                },
                disable: (row: Campaign | null) => {
                    return (row?.total.faces_static === 0 && row?.total.faces_digital === 0) || row?.total.arts === 0;
                },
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
                        'origin',
                        'total',
                        'responsable',
                        'operation',
                        'created_by',
                        'created_at',
                        'updated_by',
                        'updated_at',
                    ],
                    contains: { fields: ['name', 'contract_code'] },
                    sort: { id: SortDirection.DESC },
                    custom_status: {
                        scheduled: Dates.format(new Date(), DateFormat.DATE_01),
                        active: Dates.format(new Date(), DateFormat.DATE_01),
                    },
                },
            },
        };
    }

    private get rangesFormGroup(): FormGroup {
        return this.campaignsFiltersFormGroups.controls['ranges'] as FormGroup;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public rangeDatesChange(value: DateRange<Date> | null): void {
        if (!value) {
            this.rangesFormGroup.reset();
        } else {
            this.rangesFormGroup.setValue({
                start: Dates.format(value.start, DateFormat.DATE_01),
                end: Dates.format(value.end, DateFormat.DATE_01),
            });
        }

        set(this.campaignsSelectorConfig, 'serviceParams.params.ranges', this.rangesFormGroup.value);
        this.campaignsSelectorConfig.serviceParams = cloneDeep(this.campaignsSelectorConfig.serviceParams);
        this.campaignControl.reset();
        this.selectedCampaign = undefined;
    }

    public operationTypeSelectionChange(): void {
        set(
            this.campaignsSelectorConfig,
            'serviceParams.params.operation_types',
            this.campaignsFiltersFormGroups.controls['operation_types'].value
        );

        this.campaignsSelectorConfig.serviceParams = cloneDeep(this.campaignsSelectorConfig.serviceParams);
        this.campaignControl.reset();
        this.selectedCampaign = undefined;
    }

    public campaignSelectionChange(value: Campaign): void {
        this.selectedCampaign = value;
        this.campaignSelected.emit(value);
    }

    public onNext(): void {
        if (this.selectedCampaign) {
            this.next.emit();
        }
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
}
