import {
    AfterViewInit,
    Component,
    EventEmitter,
    Input,
    OnChanges,
    OnDestroy,
    Output,
    SimpleChanges,
} from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianProgressDateComponent } from '@invian/components/progress-date/progress-date.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { DateRange, Dates } from '@invian/pipes/dates/dates.models';
import { TrackingService } from '@modules/admin/apps/pop/tracking/tracking.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { ServiceId } from '@shared/models/services.model';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

export interface GroupedCampaign {
    id: number;
    name: string;
    start_date: string;
    finish_date: string;
    advertiser: Advertiser;
    pending: number;
    finalized: number;
    cancelled: number;
    total: number;
}

export interface Advertiser {
    id: number;
    name: string;
    business_name: string;
}

@Component({
    selector: 'pop-tracking-campaigns',
    templateUrl: 'campaigns.component.html',
    imports: [
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianProgressDateComponent,
        InvianProgressBarComponent,
        InvianCallbackPipe,
    ],
})
export class CampaignsComponent implements OnChanges, AfterViewInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public serviceParams: ServiceParams = {
        route: 'pop/v2/cubes/campaigns/grouped',
        params: {
            fields: [],
            contains: { fields: ['name'] },
            services: ServiceId.POP_V2,
        },
    };

    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'template',
            sortable: false,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'advertiser.name', label: 'advertiser.label' },
            cell: 'advertiser.name',
            type: 'text',
            sortable: true,
            hide: { label: 'advertiser.label', visible: true },
        },
        {
            header: { key: 'start_date', label: 'range_dates.label' },
            cell: 'start_date',
            type: 'template',
            sortable: true,
            hide: { label: 'range_dates.label', visible: true },
        },
        {
            header: { key: 'total', label: 'work_orders.total' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.total', visible: true },
        },
        {
            header: { key: 'pending', label: 'work_orders.pendings' },
            cell: 'pending',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.pendings', visible: true },
        },
        {
            header: { key: 'cancelled', label: 'work_orders.canceleds' },
            cell: 'cancelled',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.canceleds', visible: true },
        },
        {
            header: { key: 'finalized', label: 'work_orders.finalizeds' },
            cell: 'finalized',
            type: 'text',
            sortable: true,
            hide: { label: 'work_orders.finalizeds', visible: true },
        },
        {
            header: { key: 'advance', label: 'advance.label' },
            cell: 'advance',
            type: 'template',
            sortable: false,
            hide: { label: 'advance.label', visible: true },
        },
    ];

    @Input() search?: string | null = null;
    @Input() rangeDate: DateRange<Date> | null = null;

    @Output() loadData = new EventEmitter<number>();

    /**
     * Constructor
     */
    constructor(private trackingService: TrackingService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes) {
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.contains.text', changes['search']?.currentValue)
            );
        }

        if ('rangeDate' in changes && changes['rangeDate']?.currentValue) {
            const range = changes['rangeDate']?.currentValue as DateRange<Date>;
            this.serviceParams = cloneDeep(
                set(this.serviceParams, 'params.ranges', {
                    start: Dates.format(range.start, 'DATE_01'),
                    end: Dates.format(range.end, 'DATE_01'),
                })
            );
        }
    }

    ngAfterViewInit(): void {
        this.trackingService.updateLists.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        // Unsubscribe from all subscriptions
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getAdvance(data: GroupedCampaign): number {
        if (data.total === 0) return 0;

        return (data.finalized / data.total) * 100;
    }

    public getStatus(data: GroupedCampaign): string {
        if (data.finalized === data.total) return 'finalized';

        if (data.cancelled === data.total) return 'cancelled';

        if (data.pending !== data.total) return 'in_process';

        return 'pending';
    }
}
