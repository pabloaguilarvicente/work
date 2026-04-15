/* eslint-disable @typescript-eslint/no-explicit-any */
import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianTimeAgoPipe } from '@invian/pipes/time-ago/time-ago.pipe';
import { ActionsLogService } from '@modules/admin/settings/users/actions-logs/actions-log.service';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { setParams } from '@shared/functions/set-params';
import { QueryParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'action-logs-request-per-user',
    templateUrl: './request-per-user.component.html',
    imports: [
        ReactiveFormsModule,
        TranslateModule,
        MatButtonModule,
        MatChipsModule,
        MatButtonModule,
        MatSelectModule,
        MatInputModule,
        MatTooltipModule,
        MatIconModule,
        MatTabsModule,
        InvianTableComponent,
        InvianSearchOptionComponent,
        InvianTimeAgoPipe,
    ],
})
export class RequestPerUserComponent implements OnInit, AfterViewInit, OnDestroy {
    public sort: Sort = { active: 'total', direction: SortDirection.DESC };
    public isLoading = false;
    public search?: string | null;
    private params: any = {};
    public dataSource: any[] = [];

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
                        id: row.id,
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
            type: 'template',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'email', label: 'email.label' },
            cell: 'email',
            type: 'text',
            sortable: true,
            hide: { label: 'email.label', visible: true },
        },
        {
            header: { key: 'created_at', label: 'created_date.label' },
            cell: 'created_at',
            type: 'template',
            sortable: true,
            hide: { label: 'created_date.label', visible: true },
        },
        {
            header: { key: 'user.last_password_change', label: 'actions_log.last_password_change' },
            cell: 'user.last_password_change',
            type: 'template',
            sortable: true,
            hide: { label: 'actions_log.last_password_change', visible: true },
        },
        {
            header: { key: 'user.last_login', label: 'actions_log.last_sesion' },
            cell: 'user.last_login',
            type: 'template',
            sortable: true,
            hide: { label: 'actions_log.last_sesion', visible: true },
        },
        {
            header: { key: 'total', label: 'total.label' },
            cell: 'total',
            type: 'text',
            sortable: true,
            hide: { label: 'total.label', visible: true },
        },
    ];

    private onDestroy = new Subject<void>();

    /**
     * constructor
     */
    constructor(
        private actionsLogService: ActionsLogService,
        private usersService: UsersService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.params = cloneDeep(this.actionsLogService.filters$);
        this.getPersons();
    }

    ngAfterViewInit(): void {
        this.actionsLogService.filterChange$.pipe(takeUntil(this.onDestroy)).subscribe({
            next: (filters) => {
                this.params = filters;
                this.getPersons();
            },
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private  methods
    // -----------------------------------------------------------------------------------------------------

    private getPersons(): void {
        this.isLoading = true;

        const params = {
            fields: ['id', 'name', 'lastname', 'email', 'avatar_url', 'user.id', 'created_at'],
            contains: {
                fields: ['name', 'lastname', 'email'],
                text: this.search,
            },
            sort: { created_at: SortDirection.DESC },
            paginate: false,
        };
        this.usersService.getPersons(setParams(params)).subscribe({
            next: (response) => {
                let persons = response.data;

                if (this.params?.users && Array.isArray(this.params.users) && this.params.users.length > 0) {
                    persons = persons.filter((p: any) => this.params.users.includes(p.user?.id));
                }

                this.getRequestsByUsers(persons);
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    private getParams(): QueryParams {
        const defaultParams = {
            fields: [],
            contains: {
                fields: ['user.name', 'user.lastname', 'user.email'],
                text: this.search,
            },
            sort: { [this.sort.active || 'total']: this.sort.direction || SortDirection.DESC },
            paginate: false,
        };

        return setParams(defaultParams, this.params);
    }

    private getRequestsByUsers(persons: any[]) {
        this.actionsLogService.getRequestsByUsers(this.getParams()).subscribe({
            next: (response) => {
                persons.forEach((person) => {
                    const user = response.data.find((item: any) => item.user?.id === person.user?.id);
                    if (user) {
                        person.user.last_password_change = user.user.last_password_change;
                        person.user.last_login = user.user.last_login;
                        person.total = user.total;
                    } else {
                        person.user.last_password_change = null;
                        person.user.last_login = null;
                        person.total = 0;
                    }
                });

                this.dataSource = persons;
                this.isLoading = false;
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public  methods
    // -----------------------------------------------------------------------------------------------------

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public getSearch(value: string | null): void {
        this.search = value;
    }
}
