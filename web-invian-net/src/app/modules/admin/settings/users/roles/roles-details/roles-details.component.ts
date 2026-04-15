import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Role } from '@modules/admin/settings/users/roles/role.model';
import { PermissionsComponent } from '@modules/admin/settings/users/roles/roles-details/steps/permissions/permissions.component';
import { RolesService } from '@modules/admin/settings/users/roles/roles.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';

@Component({
    selector: 'app-roles-details',
    templateUrl: './roles-details.component.html',
    imports: [
        ReactiveFormsModule,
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
        MatSlideToggleModule,
        InvianValidationErrorPipe,
        InvianHeaderDetailsComponent,
        FuseAlertComponent,
        PermissionsComponent,
    ],
})
export class RolesDetailsComponent {
    public formGroup!: FormGroup;
    public id?: number;
    public role?: Role;
    public basicInfoCompleted = false;
    public selectedTab = 0;
    public loading = false;

    /**
     * constructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private rolesService: RolesService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.basicInfoCompleted = true;
                this.getRole();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string>(''),
            enabled: new FormControl<boolean>(true, [Validators.required]),
        });
    }

    private getRole(): void {
        if (!this.id) return;

        this.formGroup.disable();
        this.loading = true;

        this.rolesService.getRole(this.id).subscribe({
            next: (response) => {
                this.setRole(response.data);
            },
        });
    }

    private setRole(role: Role): void {
        this.role = role;
        this.formGroup.patchValue(role);
        if (!this.role.locked) this.formGroup.enable();
        this.loading = false;
    }

    private addRole(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.rolesService.addRole(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.id = response.data.id;
                this.role = response.data;
                this.selectedTab = 1;
                this.basicInfoCompleted = true;
                this.formGroup.markAsPristine();
                this.formGroup.enable();
                this.loading = false;
            },
            error: () => {
                this.formGroup.enable();
                this.loading = false;
            },
        });
    }

    private updateRole(): void {
        if (!this.id) return;

        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.rolesService.updateRole(params, this.id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.role = response.data;
                this.formGroup.markAsPristine();
                this.formGroup.enable();
                this.loading = false;
            },
            error: () => {
                this.formGroup.enable();
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.loading = true;

        if (this.id) {
            this.updateRole();
        } else {
            this.addRole();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/users/roles', () => {
                this.getRole();
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
    }
}
