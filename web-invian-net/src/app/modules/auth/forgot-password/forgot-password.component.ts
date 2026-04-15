/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterLink } from '@angular/router';
import { environment } from '@environment';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AuthService } from '@modules/auth/auth.service';
import { ForgotPasswordData } from '@modules/auth/forgot-password/forgot-password.models';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';

@Component({
    selector: 'app-forgot-password',
    templateUrl: './forgot-password.component.html',
    imports: [
        RouterLink,
        MatButtonModule,
        MatProgressSpinnerModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
    ],
})
export class AuthForgotPasswordComponent implements OnInit {
    public formGroup: FormGroup;
    public sentReset = false;
    private role: PlatformRole = 'media_owner';

    /**
     * constructor
     */
    constructor(
        private authService: AuthService,
        private invianMessages: InvianMessagesService,
        private invianFiltersService: InvianFiltersService
    ) {
        this.formGroup = new FormGroup({
            email: new FormControl<string | null>(null, [Validators.required, Validators.email]),
            redirect: new FormControl<string>(environment.webUrl + '/reset-password'),
            role: new FormControl<string | null>(null),
        });
    }

    ngOnInit(): void {
        this.getRole();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get role
     */
    private getRole(): void {
        this.role = this.invianFiltersService.get('role', 'global') ?? 'media_owner';
        this.formGroup.controls['role'].setValue(this.role);
    }

    private forgotPassword(): void {
        this.authService.forgotPassword<any, ForgotPasswordData>(this.formGroup.getRawValue()).subscribe({
            next: () => {
                this.sentReset = true;
                this.formGroup.enable();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    private nucleoohForgotPassword(): void {
        this.authService.nucleoohForgotPassword<any, ForgotPasswordData>(this.formGroup.getRawValue()).subscribe({
            next: () => {
                this.sentReset = true;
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

    public submit(): void {
        this.formGroup.disable();

        trimForm(this.formGroup);
        this.formGroup.controls['email'].setValue(this.formGroup.controls['email'].value.toLowerCase());

        switch (this.role) {
            case 'media_owner':
                this.forgotPassword();
                break;
            case 'advertiser':
                this.nucleoohForgotPassword();
                break;
        }
    }
}
