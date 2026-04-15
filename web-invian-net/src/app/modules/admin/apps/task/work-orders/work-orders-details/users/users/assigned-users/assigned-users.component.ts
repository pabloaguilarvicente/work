/* eslint-disable @typescript-eslint/no-unused-vars */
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
import { WorkOrdersUsersService } from '@modules/admin/apps/task/work-orders/work-orders-details/users/users.service';
import { WorkOrdersDetailsService } from '@modules/admin/apps/task/work-orders/work-orders-details/work-orders-details.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, includes, set, toLower } from 'lodash-es';
import { Observable, Subject, forkJoin, takeUntil } from 'rxjs';

@Component({
    selector: 'work-orders-details-assigned-users',
    templateUrl: './assigned-users.component.html',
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
export class WODetailsAssignedUsersComponent implements OnInit, OnDestroy {
    private dataSource: UsersGroupUser[] = [];
    private users: UsersGroupUser[] = [];
    private search!: string;
    private onDestroy = new Subject<void>();

    public filteredDataSource?: any[];
    public resultsLength = 0;
    public isLoading = false;

    public columns: Columns[] = [
        {
            header: { key: 'responsible', label: 'responsible.label' },
            cell: 'responsible',
            type: 'template',
            sortable: false,
            hide: { label: 'responsible.label', visible: true },
        },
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
                        id: row.user.id,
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
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                disable: (row) => !this.isEditable || row.loading,
                tooltip: () => {
                    return !this.isEditable ? 'work_orders.can_not_edit' : 'delete.label';
                },
            },
        },
    ];

    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    @Input() set workOrderId(number: number) {
        if (number) {
            this._workOrderId = cloneDeep(number);
            this.getUsersObs();
        }
    }

    private _workOrderId?: number;

    @Input() isEditable = false;

    /**
     * Constructor
     */
    constructor(
        private workOrdersDetailsService: WorkOrdersDetailsService,
        private workOrdersUsersService: WorkOrdersUsersService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCyle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.workOrdersUsersService.onUnassignedUser.pipe(takeUntil(this.onDestroy)).subscribe((res: boolean) => {
            if (res && this._workOrderId) {
                this.getUsersObs();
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
            fields: ['id', 'is_manager', 'manager', 'group', 'user'],
            sort: { ['id']: SortDirection.DESC },
            work_orders: this._workOrderId,
            paginate: false,
        };
        return setParams(defaultParams, params);
    }

    private getUsersObs(): void {
        this.workOrdersUsersService.getUsers(this.getParams()).subscribe({
            next: (response) => {
                this.formatResponse(response);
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

    private unassigUser(row: any) {
        this.workOrdersUsersService.assignedUserObs(true);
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

    public selectedResponsible(data: UsersGroupUser): void {
        data = set(data, 'loadingPut', true);
        const ListObs: Observable<any>[] = [];
        this.users.forEach((element) => {
            if (element.is_manager === true) {
                ListObs.push(
                    this.workOrdersUsersService.putUserWorkOrder(data.id, { manager: false, is_manager: false })
                );
            }
        });
        ListObs.push(this.workOrdersUsersService.putUserWorkOrder(data.id, { manager: true, is_manager: true }));
        forkJoin(ListObs)
            .pipe(takeUntil(this.onDestroy))
            .subscribe({
                next: () => {
                    this.getUsersObs();
                },
                error: () => {
                    data = set(data, 'loadingPut', false);
                },
            });
    }

    public goForward(): void {
        this.workOrdersDetailsService.setCompleteStepObservable('users');
    }
}
