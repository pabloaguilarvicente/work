import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianProgressBarComponent } from '@invian/components/progress-bar/progress-bar.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { ServiceParams, SortDirection } from '@shared/models/query-params';

@Component({
    selector: 'board-installations-dashboard-campaigns',
    templateUrl: './campaigns.component.html',
    imports: [MatTooltipModule, InvianTableComponent, InvianProgressBarComponent, InvianCallbackPipe],
})
export class CampaignsComponent implements OnChanges {
    public sort: Sort = { active: 'installed', direction: SortDirection.DESC };
    public serviceParams: ServiceParams | undefined = undefined;

    @Input() search?: string | null = null;
    @Input() segment?: number | null;

    @Output() loadData = new EventEmitter<number>();

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'installed', label: 'installed.label' },
            cell: 'installed',
            type: 'template',
            sortable: true,
            hide: { label: 'installed.label', visible: true },
        },
        {
            header: { key: 'verified', label: 'verified.label' },
            cell: 'verified',
            type: 'template',
            sortable: true,
            hide: { label: 'verified.label', visible: true },
        },
        {
            header: { key: 'uninstalled', label: 'uninstalled.label' },
            cell: 'uninstalled',
            type: 'template',
            sortable: true,
            hide: { label: 'uninstalled.label', visible: true },
        },
        {
            header: { key: 'total', label: 'total.label' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'total.label', visible: true },
        },
    ];

    ngOnChanges(changes: SimpleChanges): void {
        if ('segment' in changes && this.segment) {
            this.getService();
        }

        if ('search' in changes && this.segment) {
            this.getService();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getService(): void {
        this.serviceParams = {
            route: 'board/custom/installations/status',
            params: {
                fields: [],
                contains: { fields: ['name'], text: this.search },
                segments: this.segment,
                grouped_by: 'campaigns',
                deprecated: false,
            },
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getAdvance(value: number, total: number): number {
        if (total === 0) return 0;

        return (value / total) * 100;
    }
}
