/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, OnDestroy } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { HealthUnitsService } from '@modules/admin/apps/health/monitoring/monitoring.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'health-units-black-list',
    templateUrl: './black-list.component.html',
    imports: [TranslateModule, InvianTableComponent],
})
export class BlackListComponent implements OnDestroy {
    public resultsLength = 0;
    public isLoading = true;
    private licenceId?: number;
    public dataSource: any[] = [];
    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'application.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'route', label: 'route.label' },
            cell: 'application.exe_path',
            type: 'text',
            sortable: true,
            hide: { label: 'route.label', visible: true },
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

    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private healthUnitsService: HealthUnitsService,
        private activatedRoute: ActivatedRoute
    ) {
        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.licenceId = parseInt(params['id']);
                this.getApplicationLicences();
            }
        });
        this.healthUnitsService.onRefreshApplications.pipe(takeUntil(this.onDestroy)).subscribe((type: string) => {
            if (type === 'black') {
                this.getApplicationLicences();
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

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            fields: ['id', 'type', 'start', 'end', 'application.name', 'application.exe_path'],
            type: 'black',
            licence: this.licenceId,
        };

        return setParams(defaultParams, params);
    }

    private getApplicationLicences() {
        this.isLoading = true;
        this.healthUnitsService.getApplicationsLicences(this.getParams()).subscribe({
            next: (response) => {
                this.dataSource = response.data;
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onDeleteRow(id: number): void {
        this.healthUnitsService.deleteApplication(id).subscribe({
            next: (response: any) => {
                this.invianMessages.success(response.message);
                this.getApplicationLicences();
            },
            error: () => {
                this.getApplicationLicences();
            },
        });
    }
}
