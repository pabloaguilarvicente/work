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
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { UsersGroupsService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups.service';
import { WorkOrdersUsersService } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-unassigned-users-groups',
    templateUrl: './unassigned-users-groups.component.html',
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
export class WODetailsUnassignedUsersGroupsComponent implements OnDestroy, OnInit {
    private dataSource: UsersGroups[] = [];
    private search!: string;
    private usersGroups: UsersGroups[] = [];
    private selectedUserGroup?: UsersGroups;

    public filteredDataSource?: any[];
    public resultsLength = 0;
    public isLoading = true;

    @Input() set workOrderId(number: number) {
        if (number) {
            this._workOrderId = cloneDeep(number);
            this.getUsersGroupsObs();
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
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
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
        private usersGroupsService: UsersGroupsService,
        private workOrdersUsersService: WorkOrdersUsersService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.workOrdersUsersService.onUnassignedUser.pipe(takeUntil(this.onDestroy)).subscribe((res: boolean) => {
            if (res && this._workOrderId) {
                this.getUsersGroupsObs();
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
            fields: ['id', 'name', 'description', 'manager', 'visible', 'enabled'],
            sort: { id: SortDirection.DESC },
            work_order_id: this._workOrderId,
            assigned: false,
            paginate: false,
        };

        return setParams(defaultParams, params);
    }

    private getUsersGroupsObs(): void {
        this.usersGroupsService.getUsersGroups(this.getParams()).subscribe({
            next: (response) => {
                this.formatResponse(response);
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

    public onAddRow(data: any): void {
        data.loading = true;
        this.workOrdersUsersService
            .addGroupUsers(this._workOrderId!, {
                groups: [data.id],
            })
            .subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.getUsersGroupsObs();
                    this.workOrdersUsersService.unassignedUserObs(true);
                },
                error: () => {
                    data.loading = false;
                },
            });
    }
}
