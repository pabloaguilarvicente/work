import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianValidators } from '@invian/validators/validators';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { ProfileComponent } from '@modules/pages/profile/profile.component';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { PersonService } from '@shared/services/person.service';
import { ProfileService } from '@shared/services/profile.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'profile-security',
    templateUrl: './security.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
    ],
})
export class SecurityComponent implements OnInit, IDeactivateComponent {
    public formGroup!: FormGroup;
    public oldPasswordHide = true;
    public newPasswordHide = true;
    public confirmPasswordHide = true;
    private role: PlatformRole = 'media_owner';

    /**
     * Contructor
     */
    constructor(
        private profileService: ProfileService,
        private personService: PersonService,
        private profileComponent: ProfileComponent,
        private invianFiltersService: InvianFiltersService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    /**
     * On init
     */
    ngOnInit(): void {
        this.getRole();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup(
            {
                old_password: new FormControl<string>('', [Validators.required]),
                password: new FormControl<string>('', [Validators.required, InvianValidators.password]),
                retry_password: new FormControl<string>('', [Validators.required]),
            },
            [InvianValidators.mustMatch('password', 'retry_password')]
        );
    }

    /**
     * Get role
     */
    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
    }

    private changePassword(): void {
        this.formGroup.disable();
        this.oldPasswordHide = true;
        this.newPasswordHide = true;
        this.confirmPasswordHide = true;

        const personId = this.profileService.profile?.person.id;
        const userId = this.profileService.profile?.id;
        const params = this.formGroup.getRawValue();

        this.personService.changePassword(personId, userId, params).subscribe({
            next: () => {
                this.formGroup.reset();
                this.formGroup.enable();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private changeNucleoohPassword(): void {
        this.formGroup.disable();
        this.oldPasswordHide = true;
        this.newPasswordHide = true;
        this.confirmPasswordHide = true;

        const personId = this.profileService.profile?.person.id;
        const userId = this.profileService.profile?.id;
        const params = this.formGroup.getRawValue();

        this.personService.changeNucleoohPassword(personId, userId, params).subscribe({
            next: () => {
                this.formGroup.reset();
                this.formGroup.enable();
            },
            error: () => {
                this.formGroup.enable();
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
        switch (this.role) {
            case 'media_owner':
                this.changePassword();
                break;
            case 'advertiser':
                this.changeNucleoohPassword();
                break;
        }
    }

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.profileComponent.drawer.toggle();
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
