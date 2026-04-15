import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { Scheme } from '@fuse/services/config/config.types';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Layout } from '@layout/layout.types';
import { BrandingService } from '@modules/pages/organization/branding/branding.service';
import { PersonSettings } from '@modules/pages/profile/appearance/person-settings.model';
import { PersonSettingsService } from '@modules/pages/profile/appearance/person-settings.service';
import { ProfileComponent } from '@modules/pages/profile/profile.component';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { Profile } from '@shared/models/profile.models';
import { ProfileService } from '@shared/services/profile.service';
import { set } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'profile-appearance',
    templateUrl: './appearance.component.html',
    imports: [MatButtonModule, MatIconModule, MatTooltipModule, MatProgressSpinnerModule, TranslateModule],
})
export class AppearanceComponent implements IDeactivateComponent, OnInit {
    public formGroup!: FormGroup;
    private profile!: Profile;
    private personSettings?: PersonSettings;

    /**
     * Constructor
     */
    constructor(
        private profileComponent: ProfileComponent,
        private personSettingsService: PersonSettingsService,
        private profileService: ProfileService,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private brandingService: BrandingService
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
        this.getProfile();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            color_mode: new FormControl<Scheme>('auto', [Validators.required]),
            layout_style: new FormControl<Layout>('modern', [Validators.required]),
        });
    }

    /**
     * Get profile information
     */
    private getProfile(): void {
        this.profile = this.profileService.profile;
        this.getPersonSetting();
    }

    /**
     * Get person settings
     */
    private getPersonSetting(): void {
        this.personSettingsService.getPersonSetting(this.profile.setting!.id).subscribe({
            next: (response) => {
                this.personSettings = response.data;
                this.setPersonSetting();
            },
        });
    }

    private setPersonSetting() {
        set(this.profile, 'setting.color_mode', this.personSettings?.color_mode);
        set(this.profile, 'setting.layout_style', this.personSettings?.layout_style);
        this.profileService.profile = this.profile;

        this.formGroup.patchValue(this.personSettings!);
    }

    private updatePersonSetting(): void {
        if (!this.formGroup.dirty || this.formGroup.disabled || this.formGroup.invalid) {
            return;
        }

        this.formGroup.disable();
        const params = this.formGroup.value;

        this.personSettingsService.updatePersonSetting(this.profile.setting!.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);

                // Set the config
                this.personSettings = response.data;
                this.setPersonSetting();

                this.brandingService.updateColorMode(response.data?.color_mode);
                this.brandingService.updateLayoutStyle(response.data?.layout_style);

                this.formGroup.markAsPristine();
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
        this.updatePersonSetting();
    }

    public cancel(): void {
        if (this.formGroup?.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'))
                .subscribe((result) => {
                    if (result) {
                        this.formGroup.reset();
                        this.getProfile();
                    }
                });
        }
    }

    /**
     * Set the scheme on the config
     *
     * @param scheme
     */
    public setScheme(scheme: Scheme): void {
        this.formGroup.controls['color_mode'].setValue(scheme);
        this.formGroup.controls['color_mode'].markAsDirty();
    }

    /**
     * Set the layout on the config
     *
     * @param layout
     */
    public setLayout(layout: Layout): void {
        this.formGroup.controls['layout_style'].setValue(layout);
        this.formGroup.controls['layout_style'].markAsDirty();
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
