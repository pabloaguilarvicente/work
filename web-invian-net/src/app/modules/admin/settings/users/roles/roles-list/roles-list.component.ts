import { LowerCasePipe } from '@angular/common';
import { Component } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router, RouterLink } from '@angular/router';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Role } from '@modules/admin/settings/users/roles/role.model';
import { RolesService } from '@modules/admin/settings/users/roles/roles.service';
import { TranslateModule } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { cloneDeep, set } from 'lodash-es';

@Component({
    selector: 'app-roles-list',
    templateUrl: './roles-list.component.html',
    imports: [
        LowerCasePipe,
        RouterLink,
        ReactiveFormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatTabsModule,
        MatSelectModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        TranslateModule,
        InvianTableComponent,
        InvianBreadCrumbComponent,
        InvianSearchOptionComponent,
        InvianNumbersPipe,
    ],
})
export class RolesListComponent {
    public resultsLength = 0;

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'template',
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
            header: { key: 'users', label: 'users.label' },
            cell: 'users',
            type: 'text',
            sortable: true,
            hide: { label: 'users.label', visible: true },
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
                tooltip: (row) => (!row.locked ? 'delete.label' : 'role_administrator.not_deletable'),
                disable: (row) => row.locked,
            },
        },
    ];

    public serviceParams: ServiceParams = {
        route: 'rbac/v2/roles',
        params: {
            fields: ['id', 'name', 'description', 'locked', 'users', 'created_at'],
            contains: { fields: ['name'] },
            paginate: false,
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private rolesService: RolesService,
        private invianMessages: InvianMessagesService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public getSearch(value: string | null): void {
        this.serviceParams = cloneDeep(set(this.serviceParams, 'params.contains.text', value));
    }

    public onSelectRow(row: Role): void {
        this.router.navigate(['settings/users/roles/details', row.id]);
    }

    public deleteRole(id: number): void {
        this.rolesService.deleteRole(id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.serviceParams = cloneDeep(this.serviceParams);
            },
        });
    }
}
