import { Component, OnDestroy, OnInit } from '@angular/core';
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
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns, Sort } from '@invian/components/table/table.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UsersGroupUser } from '@modules/admin/apps/task/settings/general/users-groups/users-groups';
import { UsersGroupsUsersService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users/users.service';
import { UsersGroupsService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams, SortDirection } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'vta-users-groups-unassigned-users',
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
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UsersGroupsUnassignedUsersComponent implements OnInit, OnDestroy {
    private usersGroupsId?: number;
    private onDestroy = new Subject<void>();

    public resultsLength = 0;
    public loading = true;
    public usersLoading = new Set<number>();
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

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
                        id: row?.user?.id,
                        name: row?.name,
                        lastname: row?.lastname,
                        avatar_url:
                            row?.avatar_url === 'invian-sources/images/profile.png' ? undefined : row?.avatar_url,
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
            header: { key: 'add', label: '' },
            cell: 'add',
            type: 'template',
            sortable: false,
            hide: { label: 'options.label', visible: true },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'task/custom/persons',
        params: {
            fields: ['id', 'name', 'lastname', 'fullname', 'email', 'avatar_url', 'user.id'],
            contains: { fields: ['name', 'lastname'] },
            assigned: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private invianMessages: InvianMessagesService,
        private usersGroupsService: UsersGroupsService,
        private usersGroupsUsersService: UsersGroupsUsersService
    ) {
        this.usersGroupsService.usersGroupId.pipe(takeUntil(this.onDestroy)).subscribe((id: number) => {
            this.usersGroupsId = id;
            this.serviceParams = cloneDeep(set(this.serviceParams, 'params.groups', this.usersGroupsId));
            this.loading = false;
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ LifeCycle Hooks methods
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.usersGroupsUsersService.updateUserList.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.serviceParams = cloneDeep(this.serviceParams);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null = null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public getSort(value: Sort): void {
        this.sort = value;
    }

    public assign(data: UsersGroupUser): void {
        if (!data.user?.id) return;

        this.usersLoading.add(data.user.id);

        const params = {
            groups_id: this.usersGroupsId,
            users_id: data.user.id,
        };
        this.usersGroupsUsersService.addUser(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.usersGroupsUsersService.updateUserList = void 0;
                this.serviceParams = cloneDeep(this.serviceParams);
                this.usersLoading.delete(data.user!.id);
            },
            error: () => {
                this.usersLoading.delete(data.user!.id);
            },
        });
    }
}
