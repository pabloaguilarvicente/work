import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatRadioModule } from '@angular/material/radio';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianSearchOptionComponent } from '@invian/components/filter-menu/search-option-menu/search-option-menu.component';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Role } from '@modules/admin/settings/users/roles/role.model';
import { RolesService } from '@modules/admin/settings/users/roles/roles.service';
import { PersonRole } from '@modules/admin/settings/users/users/users-details/form-steps/roles/roles.model';
import { UsersRolesService } from '@modules/admin/settings/users/users/users-details/form-steps/roles/roles.service';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { TranslateModule } from '@ngx-translate/core';
import { SortDirection } from '@shared/models/query-params';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'users-roles',
    templateUrl: './roles.component.html',
    imports: [
        ReactiveFormsModule,
        FormsModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        MatTabsModule,
        MatSelectModule,
        MatIconModule,
        MatDialogModule,
        MatTooltipModule,
        MatRadioModule,
        MatSlideToggleModule,
        FuseAlertComponent,
        InvianSearchOptionComponent,
    ],
})
export class RolesComponent implements OnInit, OnDestroy {
    public formGroup!: FormGroup;
    public roles!: Role[];
    public personRole?: PersonRole;
    public loading = false;
    public filteredRoles: Role[] = [];
    private personId!: number;
    private onDestroy = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private rolesService: RolesService,
        private usersSettingsService: UsersRolesService,
        private usersService: UsersService,
        private invianMessages: InvianMessagesService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getRoles();
        this.getUserId();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            currentRoleId: new FormControl(undefined),
            currentPersonRoleId: new FormControl(undefined),
            roleId: new FormControl(undefined, Validators.required),
            disabled: new FormControl(false),
        });
        this.formGroup.disable();
    }

    private getRoles(): void {
        const params = {
            sort: { name: SortDirection.ASC },
        };
        this.rolesService.getRoles(params).subscribe({
            next: (response) => {
                this.roles = response.data;
                this.filteredRoles = [...this.roles];
            },
        });
    }

    private getUserId(): void {
        this.usersService
            .getUserId()
            .pipe(takeUntil(this.onDestroy))
            .subscribe((personId) => {
                this.personId = personId;
                if (this.personId) {
                    this.getPersonRoles();
                }
            });
    }

    private getPersonRoles(): void {
        this.loading = true;
        this.formGroup.disable();
        const params = {
            users: this.personId,
        };
        this.usersSettingsService.getPersonRoles(params).subscribe({
            next: (response) => {
                if (response.data && response.data.length > 0) {
                    this.setPersonRoles(response.data[0]);
                } else {
                    this.formGroup.enable();
                    this.loading = false;
                }
            },
            error: () => {
                this.formGroup.enable();
                this.loading = false;
            },
        });
    }

    private setPersonRoles(personRole: PersonRole): void {
        this.personRole = personRole;

        this.formGroup.controls['roleId'].setValue(this.personRole.role['id']);
        this.formGroup.controls['currentRoleId'].setValue(this.personRole.role['id']);
        this.formGroup.controls['currentPersonRoleId'].setValue(this.personRole['id']);
        this.formGroup.controls['disabled'].setValue(!this.personRole['enabled']);

        this.formGroup.markAsPristine();
        if (!this.personRole.locked) this.formGroup.enable();
        this.loading = false;
    }

    private addPersonRole(): void {
        const params = {
            roles_id: this.formGroup.controls['roleId'].value,
            users_id: this.personId,
        };
        this.usersSettingsService.addPersonRole(params as Partial<PersonRole>).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getPersonRoles();
            },
            error: () => {
                this.getPersonRoles();
            },
        });
    }

    private updatePersonRole(id: number, data: Partial<PersonRole>): void {
        this.usersSettingsService.savePersonRole(data, id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.getPersonRoles();
            },
            error: () => {
                this.getPersonRoles();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public cancel(): void {
        this.getPersonRoles();
    }

    public applyRolesFilter(term: string): void {
        if (!term) {
            this.filteredRoles = this.roles ? [...this.roles] : [];
            return;
        }
        this.filteredRoles = (this.roles || []).filter((r) => r.name.toLowerCase().includes(term));
    }

    public getSearch(value: string | null): void {
        this.applyRolesFilter((value || '').trim().toLowerCase());
    }

    public submit(): void {
        this.loading = true;
        this.formGroup.disable();
        const formValues = this.formGroup.getRawValue();

        if (!formValues['currentRoleId']) {
            this.addPersonRole();
        } else if (formValues['currentRoleId'] !== formValues['roleId']) {
            const params = {
                roles_id: formValues['roleId'],
                enabled: !formValues['disabled'],
            };
            this.updatePersonRole(formValues['currentPersonRoleId'], params);
        } else {
            if (formValues['currentPersonRoleId']) {
                if (this.formGroup.controls['disabled'].touched) {
                    const params = {
                        enabled: !formValues['disabled'],
                    };
                    this.updatePersonRole(formValues['currentPersonRoleId'], params);
                } else {
                    this.getPersonRoles();
                }
            } else {
                this.getPersonRoles();
            }
        }
    }
}
