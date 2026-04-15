import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { environment } from '@environment';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import {
    AdvertisingEntity,
    Contact,
    ContactRequest,
} from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';

interface ContactDialogData {
    contact?: Contact;
    typeAdv: AdvertisingEntity;
    advertiserId: number;
}

@Component({
    selector: 'app-contact-dialog',
    templateUrl: './dialog.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
    ],
})
export class ContactDialogComponent extends InvianCloseDialog<ContactDialogComponent> implements OnInit {
    public formGroup!: FormGroup;
    public imagePreviewUrl = '';
    public allowedTypes: string[] = ['image/jpeg'];

    public loading = {
        image: false,
        save: false,
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<ContactDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: ContactDialogData,
        private invianMessages: InvianMessagesService,
        private advertiserService: AdvertisersService
    ) {
        super();
    }

    ngOnInit(): void {
        this.formInit();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [Validators.required]),
            lastname: new FormControl<string | null>(null, [Validators.required]),
            gender: new FormControl<string | null>(null, [Validators.required]),
            email: new FormControl<string | null>(null, [Validators.required, Validators.email]),
            phone: new FormControl<string | null>(null, [Validators.required, InvianValidators.isPhonenumber]),
        });

        if (this.data?.contact) {
            this.formGroup.patchValue(this.data.contact);
            this.imagePreviewUrl = this.data.contact.avatar_url;
        }

        this.onBeforeClose();
    }

    /**
     * Show a image preview
     * @param file : File - File to preview
     */
    private previewImage(file: File) {
        if (file.type.startsWith('image/')) {
            this.formGroup.markAsDirty();
            const reader = new FileReader();

            reader.onload = (e: ProgressEvent<FileReader>) => {
                if (!e.target) return;
                this.imagePreviewUrl = e.target.result as string;
            };

            reader.readAsDataURL(file);
        }
    }

    /**
     * Calls the service to update a contact of an advertiser
     * @param data : Contact - Contact to update
     * @param id  : number - Contact id
     */
    private updateAdvertiserContact(data: Contact, id: number) {
        this.advertiserService.updateAdvertiserContact(data, id).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.save = false;
                this.formGroup.enable();

                this.matDialogRef.close({ ...response.data, avatar_url: this.imagePreviewUrl });
            },
            error: () => {
                this.loading.save = false;
                this.formGroup.enable();
            },
        });
    }

    /**
     * Calls the service to add a contact of an advertiser
     * @param data : Contact - Contact to add
     */
    private addAdvertiserContact(data: ContactRequest) {
        this.advertiserService.addAdvertiserContact(data).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.loading.save = false;

                //TODO: use a upload image service and get that url instead of using imagePreviewUrl
                this.matDialogRef.close({ ...response.data, avatar_url: this.imagePreviewUrl });
            },
            error: () => {
                this.loading.save = false;
                this.formGroup.enable();
            },
        });
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.closeDialog(this.formGroup);
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handle the drop event on the image uploader
     * @param $event : FileList - File list
     */
    public uploadImage($event: FileList | null) {
        if ($event === null || $event.length === 0 || !$event.item(0)) return;

        //check if the size is greater than 2MB
        const file = $event.item(0);

        if (!file) return;

        if (file.size > 2_097_152) {
            this.invianMessages.error('image_size_greater_than_2MB');
            return;
        }

        this.previewImage(file);
    }

    /**
     * Replace image if it has an error
     * @param event : any - Actual input
     */
    public onImageError(event: Event): void {
        const target = event.target as HTMLImageElement;
        target.src = 'images/profile/profile.svg';
    }

    /**
     * Save the contact added or edited and close the dialog
     */
    public onSave(): void {
        if (this.formGroup.invalid || this.loading.save || !this.formGroup.dirty || !this.data.advertiserId) {
            return;
        }

        this.loading.save = true;
        this.formGroup.disable();

        const params = this.formGroup.value;
        params.advertisers_id = this.data.advertiserId;

        if (this.data?.contact && this.data?.contact.id) {
            this.updateAdvertiserContact(params, this.data.contact.id);
            return;
        }

        params.redirect = environment.webUrl;

        this.addAdvertiserContact(params);
    }
}
