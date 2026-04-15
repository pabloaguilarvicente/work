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
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UsersGroupUser } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { UsersGroupsUsersService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users/users.service';
import { WorkOrdersUsersService } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, includes, set, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-unassigned-users',
    templateUrl: './unassigned-users.component.html',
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
    ],
})
export class WODetailsUnassignedUsersComponent implements OnInit, OnDestroy {
    private dataSource: UsersGroupUser[] = [];
    private users: UsersGroupUser[] = [];
    private search!: string;
    private responsibleUser?: UsersGroupUser;

    public filteredDataSource?: any[];
    public resultsLength = 0;
    public isLoading = true;

    @Input() set workOrderId(number: number) {
        if (number) {
            this._workOrderId = cloneDeep(number);
            this.getUsers();
        }
    }

    private _workOrderId?: number;

    @Input() isEditable = false;

    public columns: Columns[] = [
        {
            header: { key: 'user.avatar_url', label: 'photo.label' },
            cell: 'user.avatar_url',
            type: 'avatar',
            sortable: false,
            hide: { label: 'photo.label', visible: true },
            settings: {
                avatar: (row) => {
                    if (!row.user) return null;
                    return {
                        id: row.user.users_id,
                        name: row.user.name,
                        lastname: row.user.lastname,
                        avatar_url:
                            row.user.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.user.avatar_url,
                    };
                },
            },
        },

        {
            header: { key: 'name', label: 'name.label' },
            cell: [{ value: 'user.name' }, { value: 'user.lastname' }],
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'email', label: 'email.label' },
            cell: 'user.email',
            type: 'text',
            sortable: true,
            hide: { label: 'email.label', visible: true },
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
        private usersGroupsUsersService: UsersGroupsUsersService,
        private workOrdersUsersService: WorkOrdersUsersService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.workOrdersUsersService.onAssignedUser.pipe(takeUntil(this.onDestroy)).subscribe((res: boolean) => {
            if (res && this._workOrderId) {
                this.getUsers();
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
            fields: ['id', 'group', 'user', 'visible', 'enabled'],
            sort: { ['id']: SortDirection.DESC },
            assigned: false,
            paginate: false,
            work_order_id: this._workOrderId,
        };

        return setParams(defaultParams, params);
    }

    private getUsers(): void {
        this.usersGroupsUsersService.getUsers(this.getParams()).subscribe({
            next: (response) => {
                this.formatResponse(response);
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    private formatResponse(response: ResponseI): void {
        response.data.forEach((item: any) => {
            item.user.image_url = BaseUrl.format(item.user.avatar_url);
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
            this.dataSource?.filter((x) => (value ? includes(toLower(x.user?.name), toLower(value)) : true))
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public onAddRow(data: UsersGroupUser): void {
        data = set(data, 'loading', true);
        this.workOrdersUsersService
            .postUserWorkOrder({
                work_orders_id: this._workOrderId,
                groups_users_id: data.id,
                is_manager: false,
            })
            .subscribe({
                next: () => {
                    this.getUsers();
                    this.workOrdersUsersService.unassignedUserObs(true);
                },
                error: () => {
                    data = set(data, 'loading', false);
                },
            });
    }
}
