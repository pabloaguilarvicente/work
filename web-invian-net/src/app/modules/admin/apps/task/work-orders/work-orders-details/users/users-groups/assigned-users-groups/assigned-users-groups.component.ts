/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, Input, OnDestroy, OnInit } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { UsersGroupsService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups.service';
import { WorkOrdersUsersService } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users.service';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-assigned-users-groups',
    templateUrl: './assigned-users-groups.component.html',
    imports: [
        ReactiveFormsModule,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatRadioModule,
        MatFormFieldModule,
        MatInputModule,
        MatDatepickerModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianMediaFilesComponent,
    ],
})
export class WODetailsAssignedUsersGroupsComponent implements OnInit, OnDestroy {
    private dataSource: UsersGroups[] = [];
    private search!: string;
    private usersGroups: UsersGroups[] = [];
    private selectedUserGroup?: UsersGroups;
    private onDestroy = new Subject<void>();

    public filteredDataSource?: any[];
    public resultsLength = 0;
    public isLoading = true;

    @Input() set workOrderId(number: number) {
        if (number) {
            this._workOrderId = cloneDeep(number);
            this.getUsersGroups();
        }
    }
    private _workOrderId?: number;

    @Input() isEditable = false;

    public columns: Columns[] = [
        {
            header: { key: 'manager.name', label: 'responsible.label' },
            cell: 'manager.name',
            type: 'template',
            sortable: true,
            hide: { label: 'responsible.label', visible: true },
        },
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: true,
            hide: { label: 'description.label', visible: true },
        },
        {
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                disable: (row) => !this.isEditable || row.loading,
                tooltip: () => {
                    return !this.isEditable ? 'work_orders.finalized' : 'delete.label';
                },
            },
        },
    ];

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    /**
     * Constructor
     */
    constructor(
        private workOrdersDetailsService: WorkOrdersDetailsService,
        private workOrdersUsersService: WorkOrdersUsersService,
        private usersGroupsService: UsersGroupsService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.workOrdersUsersService.onUnassignedUser.pipe(takeUntil(this.onDestroy)).subscribe((res: boolean) => {
            if (res && this._workOrderId) {
                this.getUsersGroups();
            }
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(params?: QueryParams): QueryParams {
        const defaultParams = {
            fields: ['id', 'name', 'description', 'manager'],
            sort: { id: SortDirection.DESC },
            work_order_id: this._workOrderId,
            assigned: true,
        };

        return setParams(defaultParams, params);
    }

    private getUsersGroups(): void {
        this.usersGroupsService.getUsersGroups(this.getParams()).subscribe({
            next: (response) => {
                this.formatResponse(response);
                this.usersGroups = response.data;
            },
        });
    }

    private formatResponse(response: ResponseI): void {
        response.data.forEach((item: any) => {
            if (item.manager) {
                item.manager.image_url = BaseUrl.format(item.manager.avatar_url);
            }
        });
        this.dataSource = response.data;
        this.getSearch(this.search);
        this.isLoading = false;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.search = value!;
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.name), toLower(value)) : true))
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public goForward(): void {
        this.workOrdersDetailsService.setCompleteStepObservable('users');
    }
}
