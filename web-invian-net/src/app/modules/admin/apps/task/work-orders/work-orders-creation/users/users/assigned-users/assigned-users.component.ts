import { Component, Input, OnChanges, OnDestroy, SimpleChanges } from '@angular/core';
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
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-assigned-users',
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
        InvianTableComponent,
    ],
})
export class WOCreationAssignedUsersComponent implements OnChanges, OnDestroy {
    @Input() search!: string;

    private users: UsersGroupUser[] = [];
    private dataSource: UsersGroupUser[] = [];
    private onDestroy = new Subject<void>();

    public filteredDataSource: UsersGroupUser[] = [];
    public resultsLength = 0;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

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
            header: { key: 'delete', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                delete_modal: false,
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(private workOrdersNewService: WorkOrdersCreationService) {
        this.getUsersObs();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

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

    private getUsersObs(): void {
        this.workOrdersNewService
            .getUsersObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.users = data;
                this.dataSource = data.filter((element) => element.selected === true);
                this.getSearch(this.search);
            });
    }

    private getSearch(value: string | null): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.user?.name), toLower(value)) : true))
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public unassign(id: number): void {
        let assignNewManager = false;

        this.users.forEach((item) => {
            if (item.id === id) {
                item.selected = false;

                if (item.manager) {
                    item.manager = false;
                    assignNewManager = true;
                }
            }
        });

        this.users.forEach((item) => {
            if (item.selected && assignNewManager) {
                item.manager = true;
                assignNewManager = false;
            }
        });

        this.workOrdersNewService.setUsersObservable(this.users);
    }

    public selectedResponsible(data: UsersGroupUser): void {
        this.users.forEach((element) => {
            if (element.id === data.id) {
                element.manager = true;
            } else {
                element.manager = false;
            }
        });
        this.workOrdersNewService.setUsersObservable(this.users);
    }
}
