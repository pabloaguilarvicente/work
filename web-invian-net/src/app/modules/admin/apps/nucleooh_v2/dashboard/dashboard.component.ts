import { NgClass } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianFilterDateComponent } from '@invian/components/filter-menu/filter-date/filter-date.component';
import { InvianFilterSimpleMenusComponent } from '@invian/components/filter-menu/filter-simple-menus/filter-simple-menus.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { DateFormat, DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { ClosureReasonComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/closure-reason/closure-reason.component';
import { ConvertedComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/converted/converted.component';
import { CreatorsComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/creators/creators.component';
import { NucleoohExportDialogComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/export-dialog/export-dialog.component';
import { PeriodsComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/periods/periods.component';
import { StatusComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/status/status.component';
import { TimeApprovalComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/time-approval/time-approval.component';
import { TypeComponent } from '@modules/admin/apps/nucleooh_v2/dashboard/type/type.component';
import { TranslateModule } from '@ngx-translate/core';
import { BasicSelector } from '@shared/models/simple.model';
import { subMonths } from 'date-fns';

@Component({
    selector: 'app-dashboard',
    templateUrl: './dashboard.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        ReactiveFormsModule,
        InvianBreadCrumbComponent,
        InvianFilterDateComponent,
        InvianFilterSimpleMenusComponent,
        CreatorsComponent,
        StatusComponent,
        TypeComponent,
        PeriodsComponent,
        ConvertedComponent,
        ClosureReasonComponent,
        TimeApprovalComponent,
    ],
})
export class DashboardComponent {
    public rangeFilter: DateRange<string> = {
        start: `${Dates.format(subMonths(new Date(), 1), DateFormat.DATE_01)}`,
        end: `${Dates.format(new Date(), DateFormat.DATE_01)}`,
    };
    public rangeColumnControl = new FormControl<string>('start_date');
    public rangeColumnValue = 'start_date';
    public rangeColumnTitle: Record<string, string> = {
        created_at: 'created_date.label',
        start_date: 'start_date.label',
        finish_date: 'end_date.label',
        verified_at: 'verified_date.label',
        converted_at: 'converted_date.label',
        expired_at: 'expired_date.label',
    };
    public rangeColumnConfig: SelectorConfig<BasicSelector<string>> = {
        fieldConfig: {
            value: 'value',
            labels: 'label',
        },
        dataSource: [
            {
                value: 'start_date',
                label: 'start_date.label',
            },
            {
                value: 'finish_date',
                label: 'end_date.label',
            },
            {
                value: 'created_at',
                label: 'created_date.label',
            },
            {
                value: 'verified_at',
                label: 'verified_date.label',
            },
            {
                value: 'converted_at',
                label: 'converted_date.label',
            },
            {
                value: 'expired_at',
                label: 'expired_date.label',
            },
        ],
    };
    public loadingExport = false;
    public groupedBy: 'creator' | 'responsible' = 'responsible';
    private matDialog = inject(MatDialog);

    public onRangeDatesChange(event: DateRange<Date> | null): void {
        if (!event) return;

        this.rangeFilter = {
            start: `${Dates.format(event.start, DateFormat.DATE_01)}`,
            end: `${Dates.format(event.end, DateFormat.DATE_01)}`,
        };
    }

    public onRangeColumnChange(): void {
        if (!this.rangeColumnControl.value) return;

        this.rangeColumnValue = this.rangeColumnControl.value;
    }

    public onGroupedByChange(value: 'creator' | 'responsible'): void {
        this.groupedBy = value;
    }

    public onExportDialog(): void {
        this.loadingExport = true;

        this.matDialog
            .open(NucleoohExportDialogComponent, {
                data: {
                    rangeFilter: this.rangeFilter,
                    groupedBy: this.groupedBy,
                    rangeColumn: this.rangeColumnValue,
                },
                width: '100%',
                maxWidth: '400px',
                autoFocus: false,
            })
            .beforeClosed()
            .subscribe(() => {
                this.loadingExport = false;
            });
    }
}
