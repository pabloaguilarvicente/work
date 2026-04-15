import { Component, Input, OnChanges, OnDestroy, OnInit, SimpleChanges } from '@angular/core';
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
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { UsersGroupUser } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { UsersGroupsUsersService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users/users.service';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower, uniqBy } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-unassigned-users',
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
        InvianTableComponent,
    ],
})
export class WOCreationUnassignedUsersComponent implements OnInit, OnChanges, OnDestroy {
    @Input() search!: string;

    private users: UsersGroupUser[] = [];
    private responsibleUser?: UsersGroupUser;
    private dataSource: UsersGroupUser[] = [];
    private onDestroy = new Subject<void>();

    public loading = false;
    public filteredDataSource: UsersGroupUser[] = [];
    public resultsLength = 0;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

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
            header: { key: 'user.name', label: 'name.label' },
            cell: [{ value: 'user.name' }, { value: 'user.lastname' }],
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'user.email', label: 'email.label' },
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

    /**
     * Constructor
     */
    constructor(
        private workOrdersNewService: WorkOrdersCreationService,
        private usersGroupsUsersService: UsersGroupsUsersService
    ) {
        this.getUsersObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getUsers();
    }

    ngOnChanges(changes: SimpleChanges): void {
        if ('search' in changes && changes['search'].firstChange === false) {
            this.getSearch(this.search);
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getParams(): QueryParams {
        const defaultParams = {
            fields: ['id', 'user', 'visible', 'enabled'],
            sort: { id: SortDirection.DESC },
            paginate: false,
        };

        return setParams(defaultParams);
    }

    private getUsers(): void {
        this.loading = true;
        this.usersGroupsUsersService.getUsers(this.getParams()).subscribe({
            next: (response) => {
                this.users = this.formatResponse(response.data);
                this.workOrdersNewService.setUsersObservable(this.users);
                this.workOrdersNewService.setUsersGroupsObservable([]);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private formatResponse(data: UsersGroupUser[]): UsersGroupUser[] {
        data = uniqBy(data, 'user.id');
        data.forEach((item) => {
            item.selected = false;
        });
        return data;
    }

    private getUsersObs(): void {
        this.workOrdersNewService
            .getUsersObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.responsibleUser = data.find((item) => item.selected === true && item.manager === true);
                this.dataSource = data.filter((item) => item.selected === false);
                this.getSearch(this.search);
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.user?.name), toLower(value)) : true))
        );
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public assign(data: UsersGroupUser): void {
        this.users.forEach((item) => {
            if (item.id === data.id) {
                item.selected = true;
                if (!this.responsibleUser) {
                    item.manager = true;
                    this.responsibleUser = item;
                }
            }
        });
        this.workOrdersNewService.setUsersObservable(this.users);
    }
}
