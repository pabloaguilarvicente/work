import { NgClass } from '@angular/common';
import { AfterViewInit, Component } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { PeriodAndSegment } from '@invian/components/filter-menu/filter-date/filter-date.model';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { CitiesComponent } from '@modules/admin/apps/board/dashboard/cities/cities.component';
import { SalesExecutiveComponent } from '@modules/admin/apps/board/dashboard/sales-executive/sales-executive.component';
import { SalesComponent } from '@modules/admin/apps/board/dashboard/sales/sales.component';
import { TypeUnitComponent } from '@modules/admin/apps/board/dashboard/type-unit/type-unit.component';
import { Segment } from '@modules/admin/settings/general/periods/period.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'board-dashboard',
    templateUrl: './dashboard.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        TranslateModule,
        InvianBreadCrumbComponent,
        InvianFormSelectFieldComponent,
        SalesExecutiveComponent,
        SalesComponent,
        CitiesComponent,
        TypeUnitComponent,
    ],
})
export class DashboardComponent implements AfterViewInit {
    public formGroup: FormGroup = new FormGroup({
        periods: new FormControl(null, [Validators.required]),
        segments: new FormControl({ value: null, disabled: true }, [Validators.required]),
    });

    public periodSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
        },
        serviceParams: {
            route: 'periods',
            params: {
                fields: ['id', 'name', 'start_date', 'finish_date'],
                contains: { fields: ['name'] },
                sort: { id: SortDirection.DESC },
            },
        },
    };

    public segmentsFieldConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) =>
                ` ${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })}`,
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
        },
        serviceParams: null,
    };

    /**
     * Current segment data
     * @group Periods and segments
     */
    public currentSegmentData: PeriodAndSegment = {
        periods: null,
        segments: null,
        segmentValue: {
            currentValue: null,
            nextValue: null,
        },
    };

    /**
     * Constructor
     */
    constructor(private invianFiltersService: InvianFiltersService) {}

    ngAfterViewInit(): void {
        setTimeout(() => {
            this.recoverFilters();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (savedFilters.currentSegmentData && savedFilters.currentSegmentData.periods) {
            this.currentSegmentData = savedFilters.currentSegmentData;

            if (this.currentSegmentData.periods) {
                this.formGroup.controls['periods'].setValue(this.currentSegmentData.periods);
                this.onPeriodChange(this.currentSegmentData.periods);

                if (this.currentSegmentData.segments) {
                    this.formGroup.controls['segments'].setValue(this.currentSegmentData.segments);
                }
            }
        }
    }

    private getSegments(): void {
        this.segmentsFieldConfig = cloneDeep(
            set(this.segmentsFieldConfig, 'serviceParams', {
                route: `/periods/${this.formGroup.controls['periods'].value}/segments`,
                params: {
                    fields: ['id', 'name', 'start_date', 'finish_date'],
                    contains: { fields: ['name'] },
                    sort: { id: Dates.isAfterMidYear() ? SortDirection.DESC : SortDirection.ASC },
                },
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onPeriodChange(id: number | null): void {
        if (!id) {
            this.formGroup.controls['segments'].disable();
            this.formGroup.controls['segments'].setValue(null);
            this.formGroup.controls['segments'].markAsPristine();
            return;
        }

        this.formGroup.controls['segments'].enable();
        this.formGroup.controls['segments'].setValue(null);

        this.getSegments();
    }

    public onSegmentChange(value: Segment): void {
        this.currentSegmentData.segmentValue.nextValue = value;
    }

    public onCancelSegment(): void {
        this.formGroup.controls['periods'].reset(this.currentSegmentData.periods);

        if (!this.currentSegmentData.segmentValue.currentValue) {
            this.formGroup.controls['segments'].reset(this.currentSegmentData.segments);
            this.formGroup.controls['segments'].disable();
        } else {
            this.getSegments();

            this.formGroup.controls['segments'].setValue(this.currentSegmentData.segments);
            this.formGroup.controls['segments'].enable();
        }

        this.formGroup.markAsPristine();
    }

    public onAcceptSegment(): void {
        this.currentSegmentData.periods = this.formGroup.controls['periods'].value;
        this.currentSegmentData.segments = this.formGroup.controls['segments'].value;
        this.currentSegmentData.segmentValue.currentValue = this.currentSegmentData.segmentValue.nextValue;
        this.invianFiltersService.set('currentSegmentData', this.currentSegmentData);
        this.formGroup.markAsPristine();
    }
}
