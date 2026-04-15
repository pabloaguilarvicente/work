import { Platform } from '@angular/cdk/platform';
import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { NavigationService } from '@core/navigation/navigation.service';
import { fuseAnimations } from '@fuse/animations';
import { InvianFiltersService } from '@invian/services/filters/filters.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { AuthService } from '@modules/auth/auth.service';
import { ChangeEnviromentDialogComponent } from '@modules/auth/sign-in/change-enviroment-dialog/change-enviroment-dialog.component';
import { DynamicContainerComponent } from '@modules/auth/sign-in/dynamic-container/dynamic-container.component';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { TranslateModule } from '@ngx-translate/core';
import { getDetectAdBlock } from '@shared/functions/get-detect-adblock';
import { trimForm } from '@shared/functions/trimForm';
import { ProfileService } from '@shared/services/profile.service';

@Component({
    selector: 'app-sign-in',
    templateUrl: './sign-in.component.html',
    animations: fuseAnimations,
    imports: [
        RouterLink,
        MatIconModule,
        MatButtonModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatCheckboxModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        DynamicContainerComponent,
    ],
})
export class AuthSignInComponent implements OnInit, AfterViewInit {
    public formGroup: FormGroup;
    public adBlock = false;
    public isMediaOwner = true;
    private role: PlatformRole = 'media_owner';

    /**
     * Contructor
     */
    constructor(
        private router: Router,
        private activatedRoute: ActivatedRoute,
        private matDialog: MatDialog,
        private platform: Platform,
        private invianMessages: InvianMessagesService,
        private authService: AuthService,
        private profileService: ProfileService,
        private navigationService: NavigationService,
        private invianFiltersService: InvianFiltersService
    ) {
        this.formGroup = new FormGroup({
            email: new FormControl<string | null>(null, [Validators.required, Validators.email]),
            password: new FormControl<string | null>(null, [Validators.required, Validators.minLength(8)]),
            remember_me: new FormControl<boolean>(false),
        });
    }

    ngOnInit(): void {
        this.getRestoreParams();
    }

    ngAfterViewInit(): void {
        this.detectAdBlock();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Get restore params
     */
    private getRestoreParams(): void {
        this.setRole(this.invianFiltersService.get('role', 'global') ?? 'media_owner');

        this.formGroup.controls['remember_me'].setValue(this.invianFiltersService.get('rememberMe', 'global') ?? false);
    }

    /**
     * Detect ad block
     */
    private detectAdBlock(): void {
        // If the platform is iOS, we do not check for ad block
        if (this.platform.IOS) return;

        getDetectAdBlock().then((resolve) => {
            this.adBlock = resolve;

            if (resolve) {
                this.formGroup.disable();
            }
        });
    }

    private login(): void {
        this.authService.login(this.formGroup.getRawValue()).subscribe({
            next: () => {
                this.getProfile();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    /**
     * Get profile information
     */
    private getProfile(): void {
        this.profileService.getProfile().subscribe({
            next: () => {
                this.getNavigation();
            },
            error: (error: HttpErrorResponse) => {
                this.authService.signOut().subscribe();
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    /**
     * Get navigation
     */
    private getNavigation(): void {
        this.navigationService.getNavigation().subscribe({
            next: () => {
                // Set the redirect url.
                // The '/signed-in-redirect' is a dummy url to catch the request and redirect the user
                // to the correct page after a successful sign in. This way, that url can be set via
                // routing file and we don't have to touch here.
                const redirectURL =
                    this.activatedRoute.snapshot.queryParamMap.get('redirectURL') || '/signed-in-redirect';

                // Navigate to the redirect url
                this.router.navigateByUrl(redirectURL);
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    private nucleoohLogin(): void {
        this.authService.nucleoohV2Login(this.formGroup.getRawValue()).subscribe({
            next: () => {
                this.getNucleoohProfile();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    private getNucleoohProfile(): void {
        this.profileService.getNucleoohV2Profile().subscribe({
            next: () => {
                this.getNucleoohNavigation();
            },
            error: (error: HttpErrorResponse) => {
                this.invianMessages.error(error.error?.message || error.message);
                this.formGroup.enable();
            },
        });
    }

    private getNucleoohNavigation(): void {
        this.navigationService.getNucleoohNavigation().subscribe({
            next: () => {
                // Set the redirect url.
                this.router.navigateByUrl('/nucleooh/opportunities');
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
        if (this.formGroup.invalid) {
            return;
        }

        this.formGroup.disable();

        trimForm(this.formGroup);
        this.formGroup.controls['email'].setValue(this.formGroup.controls['email'].value.toLowerCase());

        switch (this.role) {
            case 'media_owner':
                this.login();
                break;
            case 'advertiser':
                // this.formGroup.enable();
                this.nucleoohLogin();
                break;
        }
    }

    public changeEnvironment(): void {
        const dialogRef = this.matDialog.open(ChangeEnviromentDialogComponent, {
            autoFocus: false,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
        dialogRef.afterClosed().subscribe((result) => {
            if (result) {
                window.location.href = result.url;
            }
        });
    }

    public setRole(role: PlatformRole): void {
        switch (role) {
            case 'media_owner':
                this.isMediaOwner = true;
                break;
            case 'advertiser':
                this.isMediaOwner = false;
                break;
        }

        this.role = role;
        this.invianFiltersService.set('role', role, 'global');
    }

    public setRememberMe(): void {
        this.invianFiltersService.set('rememberMe', this.formGroup.controls['remember_me'].value, 'global');
    }
}
