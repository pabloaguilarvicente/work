import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianTrimDirective } from '@invian/directives/trim-input/trim-input.directive';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianImagesPipe } from '@invian/pipes/images/images.pipe';
import { InvianNoCachePipe } from '@invian/pipes/no-cache/no-cache.pipe';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { GeneralSettingsMercadoohService } from '@modules/admin/apps/mercadooh/settings/general/general.service';
import { FileTypes } from '@modules/pages/organization/organization.models';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-ecommerce',
    templateUrl: './ecommerce.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatDividerModule,
        MatSelectModule,
        MatSlideToggleModule,
        TranslateModule,
        InvianImagesPipe,
        InvianNoCachePipe,
        InvianUploadComponent,
        InvianValidationErrorPipe,
        InvianTrimDirective,
    ],
})
export class EcommerceComponent {
    @Input() platformSettingsForm?: FormGroup;

    public loading = {
        logo: false,
        icon: false,
        preview: false,
    };
    public allowedTypes = {
        logo: ['image/png'],
        icon: ['image/png'],
        preview: ['image/jpeg'],
    };

    @Output() settingChange = new EventEmitter<void>();

    /**
     * constructor
     */
    constructor(private settingsService: GeneralSettingsMercadoohService) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.platformSettingsForm?.controls;
    }
    public get formControlsAnalytics() {
        return (this.platformSettingsForm?.get('analytics') as FormGroup).controls;
    }
    public get formControlsPaymentGateway() {
        return (this.platformSettingsForm?.get('payment_gateway') as FormGroup).controls;
    }

    public get formControlsLayout() {
        return (this.platformSettingsForm?.get('layout') as FormGroup).controls;
    }

    public get formControlsLimit() {
        return (this.platformSettingsForm?.get('limit') as FormGroup).controls;
    }

    public get formControlsMaps() {
        return (this.platformSettingsForm?.get('maps') as FormGroup).controls;
    }

    public onFileChange(files: File[], typeFile: FileTypes): void {
        if (files.length === 0) return;
        const file = files[0];
        this.uploadFile(file, typeFile);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private uploadFile(file: File, option: string): void {
        const formData = new FormData();
        formData.append('file', file);

        switch (option) {
            case 'logo':
                this.loading.logo = true;
                this.settingsService.uploadClientLogo(formData).subscribe({
                    next: (response) => {
                        const logoUrl = BaseUrl.format(response.data.path);
                        this.formControlsLayout['logo_url']?.setValue(null);
                        setTimeout(() => {
                            this.formControlsLayout['logo_url']?.setValue(logoUrl);
                            this.platformSettingsForm?.markAsDirty();
                            this.loading.logo = false;
                        });
                    },
                    error: () => {
                        this.loading.logo = false;
                    },
                });
                break;
            case 'icon':
                this.loading.icon = true;
                this.settingsService.uploadClientIcon(formData).subscribe({
                    next: (response) => {
                        const iconUrl = BaseUrl.format(response.data.path);
                        this.formControlsLayout['icon_url']?.setValue(null);
                        setTimeout(() => {
                            this.formControlsLayout['icon_url']?.setValue(iconUrl);
                            this.platformSettingsForm?.markAsDirty();
                            this.loading.icon = false;
                        });
                    },
                    error: () => {
                        this.loading.icon = false;
                    },
                });
                break;
            case 'preview_url':
                this.loading.preview = true;
                this.settingsService.uploadClientPreview(formData).subscribe({
                    next: (response) => {
                        const iconUrl = BaseUrl.format(response.data.path);
                        this.formControlsLayout['preview_url']?.setValue(null);
                        setTimeout(() => {
                            this.formControlsLayout['preview_url']?.setValue(iconUrl);
                            this.platformSettingsForm?.markAsDirty();
                            this.loading.preview = false;
                        });
                    },
                    error: () => {
                        this.loading.preview = false;
                    },
                });
                break;
        }
    }
}
