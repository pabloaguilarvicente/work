import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { environment } from '@environment';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { AuthService } from '@modules/auth/auth.service';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { CongratulationSVGComponent } from '@shared/svgs/congratulation/congratulation.component';
import { LoadingSVGComponent } from '@shared/svgs/loading/loading.component';

@Component({
    selector: 'app-reset-password',
    templateUrl: './reset-password.component.html',
    imports: [
        RouterLink,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        LoadingSVGComponent,
        CongratulationSVGComponent,
    ],
})
export class AuthResetPasswordComponent implements OnInit {
    public formGroup!: FormGroup;
    public newPasswordHide = true;
    public confirmPasswordHide = true;
    public status: 'verifyToken' | 'verifiedToken' | 'resetSuccess' | 'resetFailed' = 'verifyToken';
    private role: PlatformRole = 'media_owner';

    /**
     * constructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private authService: AuthService,
        private invianMessages: InvianMessagesService,
        private invianFiltersService: InvianFiltersService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getRole();

        this.activatedRoute.queryParams.subscribe((params) => {
            if (params['role']) {
                this.setRole(params['role']);
            }

            if (params['token']) {
                const token = params['token'];
                this.authService.token = token;

                switch (this.role) {
                    case 'media_owner':
                        this.verifyToken(token);
                        break;
                    case 'advertiser':
                        this.nucleoohVerifyToken(token);
                        break;
                }
            } else {
                this.router.navigate(['sign-in']);
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup(
            {
                password: new FormControl<string>('', [Validators.required, InvianValidators.password]),
                confirm_password: new FormControl<string>('', [Validators.required]),
                redirect: new FormControl<string>(environment.webUrl),
            },
            [InvianValidators.mustMatch('password', 'confirm_password')]
        );
    }

    /**
     * Get role
     */
    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
    }

    private setRole(role: PlatformRole): void {
        this.role = role;
        this.invianFiltersService.set('role', role, 'global');
    }

    private verifyToken(token: string): void {
        const params = {
            token: token,
        };
        this.authService.verifyToken(params).subscribe({
            next: () => {
                this.status = 'verifiedToken';
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.status = 'resetFailed';
            },
        });
    }

    private nucleoohVerifyToken(token: string): void {
        const params = {
            token: token,
        };
        this.authService.nucleoohVerifyToken(params).subscribe({
            next: () => {
                this.status = 'verifiedToken';
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.status = 'resetFailed';
            },
        });
    }

    private resetPassword(): void {
        this.authService.resetPassword(this.formGroup.getRawValue()).subscribe({
            next: () => {
                this.status = 'resetSuccess';
                this.formGroup.enable();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    private nucleoohResetPassword(): void {
        this.authService.nucleoohResetPassword(this.formGroup.getRawValue()).subscribe({
            next: () => {
                this.status = 'resetSuccess';
                this.formGroup.enable();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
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
        this.formGroup.disable();
        this.newPasswordHide = true;
        this.confirmPasswordHide = true;

        trimForm(this.formGroup);

        switch (this.role) {
            case 'media_owner':
                this.resetPassword();
                break;
            case 'advertiser':
                this.nucleoohResetPassword();
                break;
        }
    }
}
