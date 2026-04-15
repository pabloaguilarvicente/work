/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianTrimDirective } from '@invian/directives/trim-input/trim-input.directive';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { SocialMedia, SocialMedias } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { BrandingService } from '@modules/pages/organization/branding/branding.service';
import { OrganizationComponent } from '@modules/pages/organization/organization.component';
import { Branding, FileTypes } from '@modules/pages/organization/organization.models';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { trimForm } from '@shared/functions/trimForm';
import { Profile } from '@shared/models/profile.models';
import { UploadFile } from '@shared/models/upload-file.models';
import { ProfileService } from '@shared/services/profile.service';
import { merge } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'branding',
    templateUrl: './branding.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianTableComponent,
        InvianMediaFilesComponent,
        InvianUploadComponent,
        InvianTrimDirective,
    ],
})
export class BrandingComponent implements OnInit, IDeactivateComponent {
    private profile!: Profile;

    public formGroup!: FormGroup;
    public pageView: 'reader' | 'editor' = 'reader';
    public branding?: Branding;
    public logoUrl = '';
    public iconUrl = '';
    public backgroundUrl = '';

    public socialMediaFormGroup!: FormGroup;
    public socialMediasList = SocialMedias;
    public socialMedias: SocialMedia[] = [];

    public resourcesFormGroup!: FormGroup;

    public allowedTypes = {
        logo: ['image/png'],
        icon: ['image/png'],
        background: ['image/jpeg'],
    };

    public columns: Columns[] = [
        {
            header: { key: 'name', label: 'name.label' },
            cell: 'name',
            type: 'text',
            sortable: false,
            hide: { label: 'name.label', visible: true },
        },
        {
            header: { key: 'url', label: 'url.label' },
            cell: 'url',
            type: 'text',
            sortable: false,
            hide: { label: 'url.label', visible: true },
        },
        {
            header: { key: 'delete_option', label: '' },
            cell: 'id',
            type: 'delete_option',
            sortable: false,
            hide: { label: 'options.label', visible: true },
            settings: {
                disable: () => this.pageView !== 'editor' || this.socialMediaFormGroup.disabled,
                tooltip: () => {
                    return this.pageView === 'editor' && this.socialMediaFormGroup.enabled ? 'delete.label' : '';
                },
            },
        },
    ];

    /**
     * Contructor
     */
    constructor(
        private profileService: ProfileService,
        private brandingService: BrandingService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private organizationComponent: OrganizationComponent
    ) {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.getProfile();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            platform_colors: new FormGroup({
                primary: new FormControl<string>('', [Validators.required]),
            }),
            report_colors: new FormGroup({
                primary: new FormControl<string>('', [Validators.required]),
            }),
            logo_url: new FormControl<string>('', [Validators.nullValidator]),
            icon_url: new FormControl<string>('', [Validators.nullValidator]),
            background_url: new FormControl<string>('', [Validators.nullValidator]),
            website: new FormControl<string>('', [Validators.nullValidator]),
        });
        this.formGroup.disable();

        this.socialMediaFormGroup = new FormGroup({
            social_media: new FormControl<SocialMedia | null>(null, [Validators.required]),
            url: new FormControl<string>('', [Validators.required, InvianValidators.isURL]),
        });

        this.socialMediaFormGroup.disable();

        this.resourcesFormGroup = new FormGroup({
            logo: new FormControl<File | null>(null),
            icon: new FormControl<File | null>(null),
            background: new FormControl<File | null>(null),
        });

        this.resourcesFormGroup.disable();
    }

    /**
     * Get profile information
     */
    private getProfile(): void {
        this.profile = this.profileService.profile;
        this.getBrands();
    }

    private setBrands(): void {
        if (this.branding) {
            this.profile.client!.brand = merge(this.profile.client?.brand, this.branding);
            this.profileService.profile = this.profile;
        } else {
            this.branding = this.profile.client?.brand;
        }

        this.formGroup.setValue({
            platform_colors: {
                primary: this.branding?.platform_colors?.primary ?? '#000000',
            },
            report_colors: {
                primary: this.branding?.report_colors?.primary ?? '#000000',
            },
            logo_url: this.branding?.logo_url,
            icon_url: this.branding?.icon_url,
            background_url: this.branding?.background_url,
            website: this.branding?.website,
        });

        const socialMedias: SocialMedia[] = [];
        for (const item in this.branding?.social_media) {
            socialMedias.push({
                id: item,
                name: this.socialMediasList.find((socialMedia) => socialMedia.id === item)?.name ?? '',
                url: this.branding?.social_media[item],
            } as SocialMedia);
            this.socialMedias = socialMedias;
        }
    }

    private updateBrands(): void {
        const params = this.formGroup.getRawValue();
        params.social_media = this.socialMedias.reduce((acc: Record<string, string>, item: SocialMedia) => {
            acc[item.id] = item.url ?? '';
            return acc;
        }, {});

        this.brandingService
            .updateBrands<object, Branding>(this.profile.client!.id, this.profile.client!.brand!.id, params)
            .subscribe({
                next: (response) => {
                    this.pageView = 'reader';
                    this.formGroup.markAsPristine();
                    this.brandingService.updateLayoutColor(this.formGroup.get('platform_colors.primary')?.value);
                    this.invianMessages.success(response.message);
                },
                error: () => {
                    this.formGroup.enable();
                    this.socialMediaFormGroup.enable();
                    this.resourcesFormGroup.enable();
                },
            });
    }

    private setImage(file: File, option: FileTypes): void {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            const image = new Image();
            image.src = reader.result as string;
            image.onload = () => {
                switch (option) {
                    case 'logo':
                        this.resourcesFormGroup.get('logo')?.setValue(file);
                        this.resourcesFormGroup.get('logo')?.markAsDirty();
                        this.logoUrl = reader.result as string;
                        break;
                    case 'icon':
                        this.resourcesFormGroup.get('icon')?.setValue(file);
                        this.resourcesFormGroup.get('icon')?.markAsDirty();

                        this.iconUrl = reader.result as string;
                        break;
                    case 'background':
                        this.resourcesFormGroup.get('background')?.setValue(file);
                        this.resourcesFormGroup.get('background')?.markAsDirty();
                        this.backgroundUrl = reader.result as string;
                        break;
                }
            };
        };
    }

    private uploadFile(): void {
        const observables = [];

        if (this.resourcesFormGroup.get('logo')?.value) {
            const formData = new FormData();
            formData.append('file', this.resourcesFormGroup.get('logo')?.value as File);
            formData.append('color_white', '#FFFFFF');
            formData.append('color_grey', '#C1C1C1');
            observables.push(
                this.brandingService.uploadLogo<UploadFile>(formData).pipe(
                    map((response) => {
                        this.formControls['logo_url'].setValue(response.data.path);
                        this.logoUrl = BaseUrl.noCache(response.data.path ?? '');
                        return response;
                    })
                )
            );
        }

        if (this.resourcesFormGroup.get('icon')?.value) {
            const formData = new FormData();
            formData.append('file', this.resourcesFormGroup.get('icon')?.value as File);
            formData.append('color_white', '#FFFFFF');
            formData.append('color_grey', '#C1C1C1');
            observables.push(
                this.brandingService.uploadIcon<UploadFile>(formData).pipe(
                    map((response) => {
                        this.formControls['icon_url'].setValue(response.data.path);
                        this.iconUrl = BaseUrl.noCache(response.data.path ?? '');
                        return response;
                    })
                )
            );
        }

        if (this.resourcesFormGroup.get('background')?.value) {
            const formData = new FormData();
            formData.append('file', this.resourcesFormGroup.get('background')?.value as File);
            observables.push(
                this.brandingService.uploadBackground<UploadFile>(formData).pipe(
                    map((response) => {
                        this.formControls['background_url'].setValue(response.data.path);
                        this.backgroundUrl = BaseUrl.noCache(response.data.path ?? '');
                        return response;
                    })
                )
            );
        }

        if (observables.length > 0) {
            this.resourcesFormGroup.disable();

            sendObservablesInSequence(observables).subscribe({
                next: () => {
                    this.updateBrands();
                },
                error: (error: HttpErrorResponse) => {
                    this.resourcesFormGroup.enable();
                    this.invianMessages.error(error.error?.message || error.message);
                },
            });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public get socialMediaControls() {
        return this.socialMediaFormGroup.controls;
    }

    public get disableSubmitButton(): boolean {
        return (
            !(this.formGroup.dirty || this.resourcesFormGroup.dirty) ||
            this.formGroup.disabled ||
            this.resourcesFormGroup.disabled ||
            this.formGroup.invalid ||
            this.resourcesFormGroup.invalid
        );
    }

    public submit(): void {
        trimForm(this.formGroup);

        this.formGroup.disable();
        this.socialMediaFormGroup.disable();
        this.resourcesFormGroup.disable();

        if (this.resourcesFormGroup.dirty) {
            this.uploadFile();
        } else {
            this.updateBrands();
        }
    }

    public getBrands(): void {
        this.brandingService.getBrands<Branding>(this.profile!.client!.id, this.profile!.client!.brand!.id).subscribe({
            next: (response) => {
                this.branding = response.data;

                this.logoUrl = BaseUrl.noCache(this.branding?.logo_url ?? '');
                this.iconUrl = BaseUrl.noCache(this.branding?.icon_url ?? '');
                this.backgroundUrl = BaseUrl.noCache(this.branding?.background_url ?? '');

                this.setBrands();
            },
        });
    }

    public onFileChange(files: File[], typeFile: FileTypes): void {
        if (files.length === 0) return;
        this.setImage(files[0], typeFile);
    }

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        // Toggle the drawer
        this.organizationComponent.drawer.toggle();
    }

    /**
     * Validate Existence for object in object array
     * @param key Key name of object
     * @param dataSorce Array of object
     * @param valueId Value of id
     */
    public validateExistence(key: string, dataSorce: any[], valueId: any) {
        let alreadyExist = false;

        if (dataSorce && dataSorce.length > 0) {
            dataSorce.forEach((element) => {
                if (element[key] === valueId) {
                    alreadyExist = true;
                }
            });
        }

        return alreadyExist;
    }

    /**
     * Add Social Media
     */
    public addSocialMedia(): void {
        const social_media: SocialMedia = this.socialMediaControls['social_media']?.value;
        social_media.url = this.socialMediaControls['url']?.value;

        this.socialMedias = this.socialMedias.concat(social_media);

        this.socialMediaControls['social_media']?.setValue(null);
        this.socialMediaControls['url']?.setValue(null);
        this.socialMediaFormGroup.markAsUntouched();

        this.formGroup.markAsDirty();
    }

    /**
     * Delete Social Media
     */
    public deleteSocialMedia(id: string | number): void {
        this.socialMedias = this.socialMedias.filter((item) => item.id !== id);

        this.formGroup.markAsDirty();
    }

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
