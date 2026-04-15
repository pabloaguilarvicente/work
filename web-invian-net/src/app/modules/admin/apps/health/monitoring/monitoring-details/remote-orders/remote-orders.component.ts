/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianDatesPipe } from '@invian/pipes/dates/dates.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'health-units-remote-orders',
    templateUrl: './remote-orders.component.html',
    imports: [InvianTableComponent, InvianMediaFilesComponent, InvianDatesPipe],
})
export class RemoteOrdersComponent implements OnInit, OnDestroy {
    public resultsLength = 0;
    public isLoading = true;
    public dataSource: any[] = [];
    public columns: Columns[] = [
        {
            header: { key: 'status', label: 'status.label' },
            cell: 'status',
            type: 'status',
            sortable: true,
            hide: { label: 'status.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'command.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'capture_date', label: 'capture_date.label' },
            cell: 'capture_date',
            type: 'template',
            sortable: true,
            hide: { label: 'capture_date.label', visible: true },
        },
        {
            header: { key: 'captured.by.name', label: 'created_by.label' },
            cell: 'captured.by.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'created_by.label', visible: true },
            settings: {
                tooltip: (row) => {
                    return row.captured.by ? row.captured.by.name + ' ' + row.captured.by.lastname : 'Invian';
                },
                avatar: (row) => {
                    if (row.captured.by) {
                        return {
                            id: row.captured.by.id,
                            name: row.captured.by.name,
                            lastname: row.captured.by.lastname,
                            avatar_url:
                                row.captured.by.avatar_url === 'invian-sources/images/profile.png'
                                    ? undefined
                                    : row.captured.by.avatar_url,
                        };
                    } else {
                        return {
                            id: 0,
                            name: 'Invian',
                        };
                    }
                },
            },
        },
        {
            header: { key: 'image', label: 'response.label' },
            cell: '',
            type: 'template',
            sortable: true,
            hide: { label: 'response.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    @Input() unitDevice?: any;
    private onDestroy = new Subject<void>();

    /**
     * constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private healthUnitsService: HealthUnitsService
    ) {}

    ngOnInit(): void {
        if (this.unitDevice) {
            this.getRemoteOrders();
        }

        this.healthUnitsService.onSetUnitDevice.pipe(takeUntil(this.onDestroy)).subscribe((unitDevice) => {
            if (unitDevice) {
                this.unitDevice = unitDevice;
                this.getRemoteOrders();
            }
        });

        this.healthUnitsService.onRefreshCommands.pipe(takeUntil(this.onDestroy)).subscribe((resp: boolean) => {
            if (resp) {
                this.getRemoteOrders();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getRemoteOrders() {
        this.isLoading = true;
        this.healthUnitsService.getCommandsList(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.isLoading = false;
            },
        });
    }

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            devices: [this.unitDevice.device.id],
            sort: {
                id: SortDirection.DESC,
            },
        };

        return setParams(defaultParams, params);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onDeleteRow(id: number): void {
        this.healthUnitsService.deleteCommand(id).subscribe({
            next: (response: any) => {
                this.invianMessages.success(response.message);
                this.getRemoteOrders();
            },
            error: () => {
                this.getRemoteOrders();
            },
        });
    }
}
