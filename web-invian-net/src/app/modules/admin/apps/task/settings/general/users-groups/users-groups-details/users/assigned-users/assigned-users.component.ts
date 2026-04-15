import { Component, EventEmitter, OnDestroy, OnInit, Output } from '@angular/core';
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
    selector: 'vta-users-groups-assigned-users',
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
        MatSlideToggleModule,
        MatSelectModule,
        TranslateModule,
        InvianSearchOptionComponent,
        InvianTableComponent,
    ],
})
export class UsersGroupsAssignedUsersComponent implements OnInit, OnDestroy {
    @Output() loadData = new EventEmitter<number>();

    private onDestroy = new Subject<void>();

    public usersGroupsId?: number;
    public loading = true;
    public usersLoading = new Set<number>();
    public sort: Sort = { active: 'id', direction: SortDirection.DESC };

    public columns: Columns[] = [
        {
            header: { key: 'is_manager', label: 'responsible.label' },
            cell: 'is_manager',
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
            header: { key: 'name', label: 'name.label' },
            cell: 'user.name',
            type: 'text',
            sortable: true,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'lastname', label: 'lastname.label' },
            cell: 'user.lastname',
            type: 'text',
            sortable: true,
            hide: { label: 'lastname.label', visible: true },
        },
        {
            header: { key: 'email', label: 'email.label' },
            cell: 'user.email',
            type: 'text',
            sortable: true,
            hide: { label: 'email.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                tooltip: (row: UsersGroupUser) => {
                    return row.is_manager ? 'user_group.requires_reassigning_management' : null;
                },
                disable: (row: UsersGroupUser) => {
                    return row.is_manager ?? false;
                },
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'task/groups/users',
        params: {
            fields: ['id', 'user', 'is_manager', 'enabled', 'visible'],
            contains: { fields: ['user.name', 'user.lastname'] },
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

    public unassign(id: number): void {
        this.usersGroupsUsersService.deleteUser(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.usersGroupsUsersService.updateUserList = void 0;
                this.serviceParams = cloneDeep(this.serviceParams);
            },
            error: () => {
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }

    public selectedResponsible(data: UsersGroupUser): void {
        if (data.is_manager) return;

        data.is_manager = !data.is_manager;
        this.usersLoading.add(data.id);

        this.usersGroupsUsersService.editUser(data.id, data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
                this.usersLoading.delete(data.id);
            },
            error: () => {
                data.is_manager = !data.is_manager;
                this.usersLoading.delete(data.id);
            },
        });
    }
}
