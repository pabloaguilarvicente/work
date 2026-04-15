import { AsyncPipe, LowerCasePipe, NgClass } from '@angular/common';
import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianExportComponent } from '@invian/components/export/export.component';
import { InvianFilterOptionMenusComponent } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.component';
import { FilterColumns } from '@invian/components/filter-menu/filter-option-menus/filter-option-menus.model';
import { InvianHideOptionComponent } from '@invian/components/filter-menu/hide-option-menu/hide-option-menu.component';
import { InvianOrderOptionComponent } from '@invian/components/filter-menu/order-option-menu/order-option-menu.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianUserComponent } from '@invian/components/user/user.component';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PersonRole } from '@modules/admin/settings/users/users/users-details/form-steps/roles/roles.model';
import { UsersRolesService } from '@modules/admin/settings/users/users/users-details/form-steps/roles/roles.service';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { Person } from '@shared/models/person.model';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { PaginatedResponse } from '@shared/models/response.models';
import { PageSizeService } from '@shared/services/page-size.service';
import { ProfileService } from '@shared/services/profile.service';
import { chain } from 'lodash';

interface Filters {
    roles?: number[];
    categories?: number;
}

@Component({
    selector: 'app-users-list',
    templateUrl: './users-list.component.html',
    imports: [
        NgClass,
        RouterLink,
        AsyncPipe,
        LowerCasePipe,
        MatPaginatorModule,
        MatMenuModule,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianFilterOptionMenusComponent,
        InvianExportComponent,
        InvianOrderOptionComponent,
        InvianHideOptionComponent,
        InvianUserComponent,
        InvianNumbersPipe,
    ],
})
export class UsersListComponent implements AfterViewInit {
    @ViewChild(MatPaginator, { static: true }) matPaginator!: MatPaginator;

    private search: string | null = '';

    public selectedFilters: Filters = {};
    public viewMode = 'grid';
    public resultsLength = 0;
    public loading = true;
    public sort: Sort = { active: 'created_at', direction: SortDirection.DESC };
    public dataSource: Person[] = [];
    public personRole = new Map<number, PersonRole>();

    public filterColumns: FilterColumns[] = [
        {
            type: 'fast',
            filter: 'roles',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: true,
            cleanable: true,
            label: 'roles.label',
            multiple: true,
            serviceParams: {
                route: 'rbac/v2/roles',
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
        {
            type: 'fast',
            filter: 'categories',
            fieldConfig: {
                value: 'id',
                labels: 'name',
            },
            searchable: true,
            cleanable: true,
            label: 'categories.label',
            multiple: true,
            serviceParams: {
                route: `clients/${this.profileService.profile.client?.id}/categories`,
                params: {
                    fields: ['id', 'name'],
                    contains: { fields: ['name'] },
                    sort: { name: SortDirection.ASC },
                    paginate: false,
                },
            },
        },
    ];

    public columns: Columns[] = [
        {
            header: { key: 'avatar_url', label: 'photo.label' },
            cell: 'avatar_url',
            type: 'avatar',
            sortable: false,
            hide: { label: 'photo.label', visible: true },
            settings: {
                avatar: (row) => {
                    return {
                        id: row.user.id,
                        name: row.name,
                        lastname: row.lastname,
                        avatar_url: row.avatar_url === 'invian-sources/images/profile.png' ? undefined : row.avatar_url,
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
            header: { key: 'lastname', label: 'lastname.label' },
            cell: 'lastname',
            type: 'text',
            sortable: true,
            hide: { label: 'lastname.label', visible: true },
        },
        {
            header: { key: 'email', label: 'email.label' },
            cell: 'email',
            type: 'text',
            sortable: true,
            hide: { label: 'email.label', visible: true },
        },
        {
            header: { key: 'role', label: 'role.label' },
            cell: 'role',
            type: 'template',
            sortable: false,
            hide: { label: 'role.label', visible: true },
        },
        {
            header: { key: 'job_title', label: 'job.label' },
            cell: 'job_title',
            type: 'text',
            sortable: false,
            hide: { label: 'job.label', visible: false },
        },
        {
            header: { key: 'description', label: 'description.label' },
            cell: 'description',
            type: 'text',
            sortable: false,
            hide: { label: 'description.label', visible: false },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'date',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                tooltip: (row) =>
                    this.personRole.get(row.id) && !this.personRole.get(row.id)?.locked
                        ? 'delete.label'
                        : 'user_administrator.not_deletable',
                disable: (row) => (this.personRole.get(row.id) && this.personRole.get(row.id)?.locked ? true : false),
            },
        },
    ];

    /**
     * Constructor
     */
    constructor(
        public pageSizeService: PageSizeService,
        private router: Router,
        private invianMessages: InvianMessagesService,
        private invianConfirmationService: InvianConfirmationService,
        private invianFiltersService: InvianFiltersService,
        private usersService: UsersService,
        private usersRolesService: UsersRolesService,
        private profileService: ProfileService
    ) {}

    ngAfterViewInit(): void {
        this.recoverFilters();
        this.getUsers();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private recoverFilters(): void {
        const savedFilters = this.invianFiltersService.getAll();

        if (!savedFilters) return;

        if (this.matPaginator) {
            if (savedFilters.offset) {
                this.matPaginator.pageIndex = (savedFilters.offset ?? 1) - 1;
            }

            if (savedFilters.limit) {
                this.matPaginator.pageSize = savedFilters.limit;
            }
        }

        this.selectedFilters = savedFilters.filtersSelected ?? this.selectedFilters;
        this.sort = savedFilters.sort ?? this.sort;
        this.search = savedFilters.search ?? this.search;
        this.viewMode = savedFilters.viewMode ?? this.viewMode;
    }

    private getUsers(reloadPagination?: boolean): void {
        if (reloadPagination) {
            this.matPaginator.pageIndex = 0;
        }

        this.loading = true;
        this.usersService.getPersons(this.getParams()).subscribe({
            next: (response) => {
                this.setUsers(response);
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const queryParams = {
            fields: [
                'id',
                'name',
                'lastname',
                'email',
                'description',
                'created_at',
                'avatar_url',
                'job_title',
                'role',
                'user.id',
            ],
            contains: {
                fields: ['fullname', 'email'],
                text: this.search,
            },
            sort: { [this.sort.active]: this.sort.direction },
            offset: this.matPaginator.pageIndex + 1,
            limit: this.matPaginator.pageSize,
        };

        const params = setParams(queryParams, this.selectedFilters);

        this.invianFiltersService.set('filtersSelected', this.selectedFilters);
        this.invianFiltersService.set('sort', this.sort);
        this.invianFiltersService.set('offset', this.matPaginator.pageIndex + 1);
        this.invianFiltersService.set('limit', this.matPaginator.pageSize);

        return params;
    }

    private setUsers(response: PaginatedResponse<Person[]>): void {
        this.dataSource = response.data;
        this.resultsLength = response.meta.total;
        this.loading = false;
        this.getRolesUsers();
    }

    private getRolesUsers() {
        const users = chain(this.dataSource).map('user.id').difference(Array.from(this.personRole.keys())).value();

        if (users.length === 0) return;

        const params = {
            users: users,
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.usersRolesService.getPersonRoles(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    response.data.forEach((item: PersonRole) => {
                        this.personRole.set(item.user.id, item);
                    });
                }
            },
        });
    }

    private deleteUser(idPerson: number, idUser: number): void {
        this.usersService.deleteUser(idPerson, idUser).subscribe((response) => {
            this.invianMessages.success(response.message);
        });
    }

    private deletePerson(id: number): void {
        this.usersService.deletePerson(id).subscribe((response) => {
            this.invianMessages.success(response.message);

            this.getUsers();
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(search: string | null): void {
        this.search = search;
        this.getUsers(true);
    }

    public getSort(value: Sort): void {
        this.sort = value;
        this.getUsers(true);
    }

    public goToDetails(data: Person): void {
        this.router.navigate(['/settings/users/users/details', data.id]);
    }

    public onDeleteDialog(data: Person): void {
        this.invianConfirmationService
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.onDelete(data);
                }
            });
    }

    public onDelete(data: Person): void {
        if (data.user?.id) {
            this.deleteUser(data.id, data.user.id);
        }

        this.deletePerson(data.id);
    }

    public onPageChange(value: PageEvent): void {
        this.pageSizeService.setPageSize(value.pageSize);
        this.getUsers();
    }

    public getSelection(value: Filters): void {
        this.selectedFilters = value;
        this.getUsers(true);
    }

    /**
     * Change view mode
     * @param mode : number - 1 = Grid Mode, 2 = List Mode
     */
    public toggleViewMode(mode: string): void {
        if (this.viewMode === mode) {
            return;
        }

        this.invianFiltersService.set('viewMode', mode);
        this.viewMode = mode;
    }

    public goToRole(id?: number): void {
        this.router.navigate(['settings/users/roles/details', id]);
    }
}
