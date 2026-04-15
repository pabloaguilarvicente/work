/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, effect, EventEmitter, Input, input, Output } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianTableComponent } from '@invian/components/table/table.component';
import { Columns } from '@invian/components/table/table.models';
import { InvianTrimDirective } from '@invian/directives/trim-input/trim-input.directive';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianValidators } from '@invian/validators/validators';
import { SocialMedia, SocialMedias } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { TranslateModule } from '@ngx-translate/core';

@Component({
    selector: 'app-social-media',
    templateUrl: './social-media.component.html',
    imports: [
        ReactiveFormsModule,
        MatFormFieldModule,
        MatButtonModule,
        MatIconModule,
        MatInputModule,
        MatTooltipModule,
        MatSelectModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianTableComponent,
        InvianTrimDirective,
        FuseAlertComponent,
    ],
})
export class SocialMediaComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() socialMedias: SocialMedia[] = [];
    readonly hasPlatform = input<boolean>(false);

    socialMediaForm!: FormGroup;
    socialMediasList = SocialMedias;
    columns: Columns[] = [
        {
            header: { key: 'id', label: 'name.label' },
            cell: 'id',
            type: 'template',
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
        },
    ];

    @Output() settingChange = new EventEmitter<SocialMedia[]>();

    /**
     * Constructor
     */
    constructor(private formBuilder: FormBuilder) {
        this.initForm();

        effect(() => (this.hasPlatform() ? this.socialMediaForm.enable() : this.socialMediaForm.disable()));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm() {
        this.socialMediaForm = this.formBuilder.group({
            social_media: null,
            url: [null, [Validators.minLength(3), InvianValidators.isURL]],
        });
    }
    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    get formControls() {
        return this.socialMediaForm?.controls;
    }

    /**
     * Add Social Media
     */
    public addSocialMedia(): void {
        const social_media: SocialMedia = this.formControls['social_media']?.value;
        social_media.url = this.formControls['url']?.value;
        social_media.selected = true;

        this.socialMedias = this.socialMedias.concat(social_media);
        this.platformSettingsForm?.markAsDirty();
        this.settingChange.emit(this.socialMedias);

        this.formControls['social_media']?.setValue(null);
        this.formControls['url']?.setValue(null);
    }

    /**
     * Delete Social Media
     */
    public deleteSocialMedia(id: string | number): void {
        this.socialMedias.forEach((item) => (item.id === id ? (item.selected = false) : null));
        this.socialMedias = this.socialMedias.filter((item) => item.id !== id);
        this.settingChange.emit(this.socialMedias);
        this.platformSettingsForm?.markAsDirty();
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
}
