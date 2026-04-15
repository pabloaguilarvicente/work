import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Router } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { UsersGroupsUsersService } from '@modules/admin/apps/task/settings/general/users-groups/users-groups-details/users/users.service';
import { TaskLicence } from '@modules/admin/apps/task/settings/licences/licence.model';
import { LicencesService } from '@modules/admin/apps/task/settings/licences/licences.service';
import { ConvertToWorkOrderRequest, Incidence } from '@modules/admin/dashboard/incidences/incidence.model';
import { IncidencesService } from '@modules/admin/dashboard/incidences/incidences.service';
import { Serie } from '@modules/admin/settings/general/series/series.model';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { BasicSelector, SimpleModel } from '@shared/models/simple.model';
import { Subject } from 'rxjs';

interface UserOption {
    id: number;
    is_manager: boolean;
    user: {
        name: string;
        lastname: string;
    };
}

@Component({
    selector: 'app-convert-in-task-dialog',
    templateUrl: './convert-in-task-dialog.component.html',
    imports: [
        TranslateModule,
        MatIconModule,
        MatButtonModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        FuseAlertComponent,
        ReactiveFormsModule,
        InvianFormSelectFieldComponent,
        MatFormFieldModule,
        MatSelectModule,
    ],
})
export class ConvertInTaskDialogComponent implements OnInit, OnDestroy {
    private onDestroy = new Subject<void>();

    public formGroup!: FormGroup;
    public loading = {
        users: false,
        groups: false,
        save: true,
    };
    public groups: SimpleModel[] = [];
    public selectedUser: UserOption | null = null;
    public viiaTaskLicence: TaskLicence | null = null;

    public categoriesSelectorConfig: SelectorConfig<SimpleModel> = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'task/categories/workorders',
            params: {
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
            },
        },
    };

    public seriesSelectorConfig: SelectorConfig<Serie> = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row?.name + ' | ' + row?.prefix,
            captions: 'description',
        },
        serviceParams: {
            route: 'series',
            params: {
                fields: ['id', 'name', 'prefix', 'description'],
                contains: { fields: ['name'] },
                sort: { name: SortDirection.ASC },
                paginate: false,
            },
        },
    };

    public responsableTypes: BasicSelector[] = [
        {
            label: 'users.label',
            value: 'users',
        },
        {
            label: 'user_groups.label',
            value: 'groups',
        },
    ];

    public userSelectorConfig: SelectorConfig<UserOption> = {
        fieldConfig: {
            value: 'id',
            avatar: 'user.avatar_url',
            labels: (row) => `${row?.user.name} ${row?.user.lastname}`,
            captions: 'group.name',
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<ConvertInTaskDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Incidence,
        private invianMessages: InvianMessagesService,
        private incidencesService: IncidencesService,
        private taskLicenceService: LicencesService,
        private usersGroupsUsersService: UsersGroupsUsersService,
        private router: Router
    ) {}

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            categories: new FormControl(null, Validators.required),
            series: new FormControl(null, Validators.required),
            responsable_type: new FormControl('users', Validators.required),
            groups: new FormControl(null),
            users: new FormControl(null, Validators.required),
        });

        this.getViiaTaskLicenceByUnitId(this.data.unit.id);

        this.responsableTypeChanges();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get viia task licence by unit id and if it exists, get the selector options
     * @param unitId : number - unit id
     */
    private getViiaTaskLicenceByUnitId(unitId: number): void {
        const params = {
            units: [unitId],
            type_licences: 'unit',
            paginate: false,
        };
        this.taskLicenceService.getLicences(params).subscribe({
            next: (response) => {
                this.viiaTaskLicence = response.data[0] || null;
                this.loading.save = false;

                if (!response.data[0]) {
                    this.formGroup.controls['responsable_type'].disable();
                    return;
                }

                this.getUserSelectorOptions();
            },
            error: () => {
                this.loading.save = false;
            },
        });
    }

    /**
     * Get user selector options
     */
    private getUserSelectorOptions(): void {
        if (!this.viiaTaskLicence) return;

        // Disabled fields while data is loading
        this.formGroup.get('users')?.disable();
        this.loading.users = true;

        const params = {
            fields: ['id', 'user.name', 'user.lastname', 'user.avatar_url', 'is_manager', 'group.name'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };

        this.usersGroupsUsersService.getUsers<UserOption>(params).subscribe({
            next: (response) => {
                this.userSelectorConfig.dataSource = response.data;
                this.formGroup.get('users')?.enable();
                this.loading.users = false;
            },
            error: () => {
                this.formGroup.get('users')?.enable();
                this.loading.users = false;
            },
        });
    }

    /**
     * Get group selector options
     */
    private getGroupSelectorOptions(): void {
        if (!this.viiaTaskLicence) return;

        // Disabled fields while data is loading
        this.formGroup.get('groups')?.disable();
        this.loading.groups = true;

        const params = {
            fields: ['id', 'name'],
            sort: { name: SortDirection.ASC },
            paginate: false,
        };

        this.taskLicenceService.getGroups<SimpleModel>(params).subscribe({
            next: (response) => {
                this.groups = response.data;
                this.formGroup.get('groups')?.enable();
                this.loading.groups = false;
            },
            error: () => {
                this.formGroup.get('groups')?.enable();
                this.loading.groups = false;
            },
        });
    }

    private responsableTypeChanges(): void {
        this.formGroup.get('responsable_type')?.valueChanges.subscribe((value) => {
            const valueToDisabled = value === 'groups' ? 'users' : 'groups';

            this.formGroup.get(valueToDisabled)?.setValue(null);
            this.formGroup.get(valueToDisabled)?.clearValidators();
            this.formGroup.get(valueToDisabled)?.updateValueAndValidity();

            this.formGroup.get(value)?.setValidators(Validators.required);
            this.formGroup.get(value)?.updateValueAndValidity();

            if (value === 'users' && this.userSelectorConfig.dataSource?.length === 0) {
                this.getUserSelectorOptions();
            }

            if (value === 'groups' && this.groups.length === 0) {
                this.getGroupSelectorOptions();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        this.matDialogRef.close();
    }

    public save(): void {
        if (this.formGroup.invalid || !this.formGroup.dirty || this.loading.save || this.viiaTaskLicence === null) {
            return;
        }

        this.loading.save = true;

        const params: ConvertToWorkOrderRequest = {
            series_id: this.formGroup.get('series')?.value,
            categories_id: this.formGroup.get('categories')?.value,
            incidences_id: this.data.id,
        };

        switch (this.formGroup.get('responsable_type')?.value) {
            case 'users':
                if (this.selectedUser) {
                    params['users'] = [
                        {
                            groups_users_id: this.selectedUser.id,
                            manager: this.selectedUser.is_manager,
                        },
                    ];
                }
                break;
            case 'groups':
                params['group'] = this.formGroup.get('groups')?.value;
                break;
        }

        this.incidencesService.convertToWorkOrder(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(response.data);
            },
            error: () => {
                this.loading.save = true;
            },
        });
    }

    /**
     * Go to viia task licence
     */
    public goToViiaTask(): void {
        this.matDialogRef.close();
        this.router.navigate(['/apps/task/settings/licences'], { queryParams: { from: this.data.unit.name } });
    }
}
