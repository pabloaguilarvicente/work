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
import { UsersGroups } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { WorkOrdersCreationService } from '@modules/admin/apps/task/work-orders/work-orders-creation/work-orders-creation.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { cloneDeep, includes, toLower } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-assigned-users-groups',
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
        InvianTableComponent,
    ],
})
export class WOCreationAssignedUsersGroupsComponent implements OnChanges, OnDestroy {
    @Input() search!: string;

    private dataSource: UsersGroups[] = [];
    private usersGroups: UsersGroups[] = [];
    private onDestroy = new Subject<void>();

    public filteredDataSource: UsersGroups[] = [];
    public resultsLength = 0;
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'manager.name', label: 'responsible.label' },
            cell: 'manager.name',
            type: 'avatar',
            sortable: true,
            hide: { label: 'responsible.label', visible: true },
            settings: {
                tooltip: (row: UsersGroups) => {
                    if (!row.manager) return null;
                    return row.manager.name + ' ' + row.manager.lastname;
                },
                avatar: (row: UsersGroups) => {
                    if (!row.manager) return null;
                    return {
                        id: row.manager.id,
                        name: row.manager.name,
                        lastname: row.manager.lastname,
                        avatar_url:
                            row.manager.avatar_url === 'invian-sources/images/profile.png'
                                ? undefined
                                : row.manager.avatar_url,
                    };
                },
            },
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
            sortable: false,
            hide: { label: 'description.label', visible: true },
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
        this.getUsersGroupsObs();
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

    private getUsersGroupsObs(): void {
        this.workOrdersNewService
            .getUsersGroupsObservable()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((data) => {
                this.usersGroups = data;
                this.dataSource = data.filter((element) => element.selected === true);
                this.getSearch(this.search);
            });
    }

    private getSearch(value: string | null): void {
        this.filteredDataSource = cloneDeep(
            this.dataSource?.filter((x) => (value ? includes(toLower(x.name), toLower(value)) : true))
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public unassign(id: number): void {
        this.usersGroups.forEach((item) => {
            if (item.id === id) item.selected = false;
        });
        this.workOrdersNewService.setUsersGroupsObservable(this.usersGroups);
    }
}
