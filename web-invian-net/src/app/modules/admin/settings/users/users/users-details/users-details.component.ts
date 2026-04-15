import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { environment } from '@environment';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { CategoriesComponent } from '@modules/admin/settings/users/users/users-details/form-steps/categories/categories.component';
import { RolesComponent } from '@modules/admin/settings/users/users/users-details/form-steps/roles/roles.component';
import { User, UserRequest } from '@modules/admin/settings/users/users/users.model';
import { UsersService } from '@modules/admin/settings/users/users/users.service';
import { genderList } from '@modules/pages/profile/account/account.models';
import { TranslateModule } from '@ngx-translate/core';
import { set } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-users-details',
    templateUrl: './users-details.component.html',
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
        MatDatepickerModule,
        InvianValidationErrorPipe,
        RolesComponent,
        CategoriesComponent,
        InvianHeaderDetailsComponent,
    ],
})
export class UsersDetailsComponent implements IDeactivateComponent {
    private pageUser?: string;
    private user?: User;
    private today = new Date();

    public formGroup!: FormGroup;
    public genders = genderList;
    public userId: number | null = null;
    public selectedTab = 0;
    public basicInfoCompleted = false;
    public hideTabs = false;
    public maxDate = new Date(this.today.getFullYear() - 17, this.today.getMonth(), this.today.getDate());
    public minDate = new Date(this.today.getFullYear() - 100, 0, 1);

    /**
     * Constructor
     */
    constructor(
        private activateRoute: ActivatedRoute,
        private usersService: UsersService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.userId = parseInt(params['id']);
                this.getUser();
                this.basicInfoCompleted = true;
            } else {
                this.pageUser = 'new';
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getUser(): void {
        this.usersService.getUser(this.userId!).subscribe((response) => {
            this.user = response.data;
            this.pageUser = 'edit';
            this.setUser(this.user);

            this.usersService.setPersonid(response.data.id);
            if (response.data.user === null) {
                this.hideTabs = true;
            } else {
                this.usersService.setUserid(response.data.user!.id);
            }
        });
    }

    private setUser(data?: User) {
        this.formGroup?.setValue({
            name: data?.name,
            lastname: data?.lastname,
            gender: data?.gender,
            email: data?.email,
            phone: data?.phone,
            birthdate: data?.birthdate,
            description: data?.description ?? '',
            job_title: data?.job_title ?? '',
        });
    }

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl('', [Validators.required]),
            lastname: new FormControl('', [Validators.required]),
            gender: new FormControl('', [Validators.required]),
            email: new FormControl('', [Validators.required, Validators.email]),
            phone: new FormControl('', [InvianValidators.isPhonenumber]),
            birthdate: new FormControl(null),
            job_title: new FormControl('', [Validators.minLength(3), Validators.maxLength(100)]),
            description: new FormControl('', [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    private saveUser(value: UserRequest): void {
        if (value.create_user) {
            this.createUser();
        } else {
            this.usersService.saveUser(value, this.userId!).subscribe((response) => {
                this.user = response.data;
                this.formGroup?.markAsPristine();
                this.formGroup?.enable();
                this.invianMessages.success(response.message);
                this.selectedTab = 1;
            });
        }
    }

    private createUser(): void {
        this.usersService.createUser(this.userId!, { reload_password: true }).subscribe({
            next: (response) => {
                this.hideTabs = false;
                this.usersService.setUserid(response.data.id);
                this.formGroup?.markAsPristine();
                this.invianMessages.success(response.message);
                this.selectedTab = 1;
            },
            error: () => {
                this.formGroup?.enable();
            },
        });
    }

    private addUser(value: UserRequest): void {
        set(value, 'create_user', true);

        this.usersService.addUser(value).subscribe({
            next: (response) => {
                this.usersService.setPersonid(response.data.id);
                this.formGroup?.enable();

                if (response.data.user) {
                    this.selectedTab = 1;
                    this.usersService.setUserid(response.data.user.id);
                } else {
                    this.selectedTab = 2;
                    this.hideTabs = true;
                }

                this.basicInfoCompleted = true;
                this.formGroup?.markAsPristine();

                this.invianMessages.success(response.message);
            },
            error: () => {
                this.formGroup?.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup?.controls || {};
    }

    public submit(): void {
        const value = this.formGroup!.value;
        value.email = value.email.toLowerCase();
        value.redirect = environment.webUrl + '/reset-password';

        /* All new users will be notified  */
        if (value.create_user) {
            value.notify_user = true;
        }

        this.formGroup?.disable();

        if (this.userId) {
            this.saveUser(value);
        } else {
            this.addUser(value);
        }
    }

    public cancel(): void {
        this.formGroup?.disable();
        if (this.pageUser === 'edit') {
            this.getUser();
        } else {
            this.formGroup?.reset();
        }
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
