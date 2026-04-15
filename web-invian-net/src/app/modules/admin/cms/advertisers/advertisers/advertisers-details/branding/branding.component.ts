import { HttpErrorResponse } from '@angular/common/http';
import { AfterViewInit, Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { PreviewDialogComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/branding/preview/preview.component';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject, concat, map, of, takeUntil } from 'rxjs';

interface UploadResponse {
    path: string;
}

@Component({
    selector: 'advertisers-branding',
    templateUrl: './branding.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianUploadComponent,
    ],
})
export class AdvertisersBrandingComponent implements OnInit, AfterViewInit, OnDestroy {
    private files: Record<string, File | null> = {
        logo: null,
        icon: null,
    };
    private onDestroy = new Subject<void>();

    public allowedTypes = ['image/png'];
    public loading = false;
    public formGroup!: FormGroup;

    public advertiser?: Advertiser;

    /**
     * Constructor
     */
    constructor(
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        private advertiserService: AdvertisersService
    ) {}

    ngOnInit(): void {
        this.formGroup = new FormGroup({
            primaryColor: new FormControl<string>('#cccbbb', Validators.required),
            secondaryColor: new FormControl<string>('#cccbbb', Validators.required),
            logo_url: new FormControl<string | null>(null),
            icon_url: new FormControl<string | null>(null),
        });
    }

    ngAfterViewInit(): void {
        this.getAdvertiserOrAgencyData();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getAdvertiserOrAgencyData(): void {
        this.advertiserService.advertiser.pipe(takeUntil(this.onDestroy)).subscribe((advertiser) => {
            this.advertiser = advertiser;

            if (advertiser) {
                this.patchValues(advertiser);
            }
        });
    }

    private patchValues(advertiser: Advertiser): void {
        setTimeout(() => {
            this.formGroup.get('primaryColor')?.setValue(advertiser.color?.primary_bg ?? '#cccbbb');
            this.formGroup.get('secondaryColor')?.setValue(advertiser.color?.secondary_bg ?? '#cccbbb');

            this.formGroup.get('logo_url')?.setValue(advertiser.logo_url ?? null);
            this.formGroup.get('icon_url')?.setValue(advertiser.icon_url ?? null);
        });
    }

    private uploadImage(file: File, option: string): Observable<ResponseI<UploadResponse> | null> {
        if (!this.advertiser) return of(null);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('color_white', '#FFFFFF');
        formData.append('color_grey', '#888888');
        formData.append('advertiser_id', this.advertiser.id.toString());

        switch (option) {
            case 'logo':
                return this.advertiserService.uploadAdvertiserLogo(formData);
            case 'icon':
                return this.advertiserService.uploadAdvertiserIcon(formData);
        }
        return of(null);
    }

    private updateAdvertiser(newAdvertiser?: Partial<Advertiser>): void {
        if (!this.advertiser || !newAdvertiser) return;

        const params = {
            ...this.advertiser,
            ...newAdvertiser,
        };

        this.advertiserService.updateAdvertiser(params, this.advertiser.id).subscribe({
            next: (response) => {
                this.loading = false;
                this.advertiserService.advertiser = response.data;

                this.files['logo'] = null;
                this.files['icon'] = null;

                this.invianMessages.success(response.message);
                this.formGroup.enable();
                this.formGroup.markAsPristine();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFileChange(files: File[], type: string): void {
        switch (type) {
            case 'logo':
                this.files['logo'] = files[0];
                this.formGroup.get('logo_url')?.markAsDirty();
                break;
            case 'icon':
                this.files['icon'] = files[0];
                this.formGroup.get('icon_url')?.markAsDirty();
                break;
        }
    }

    public onFileDelete(type: string): void {
        switch (type) {
            case 'logo':
                this.files['logo'] = null;
                this.formGroup.get('logo_url')?.setValue(null);
                this.formGroup.get('logo_url')?.markAsDirty();
                break;
            case 'icon':
                this.files['icon'] = null;
                this.formGroup.get('icon_url')?.setValue(null);
                this.formGroup.get('icon_url')?.markAsDirty();
                break;
        }
    }

    public onCancel(): void {
        this.files['logo'] = null;
        this.files['icon'] = null;

        this.patchValues(this.advertiser as Advertiser);
        this.formGroup.markAsPristine();
    }

    public onSave(): void {
        if (!this.advertiser || this.loading || this.formGroup.invalid || !this.formGroup.dirty) return;

        this.loading = true;
        this.formGroup.disable();

        const advertiserEdited: Partial<Advertiser> = {
            color: {
                primary_bg: this.formGroup.get('primaryColor')?.value,
                secondary_bg: this.formGroup.get('secondaryColor')?.value,
                primary_text: '#bfbfbf',
                secondary_text: '#bfbfbf',
            },
            logo_url: this.formGroup.get('logo_url')?.value,
            icon_url: this.formGroup.get('icon_url')?.value,
        };

        const observables: Observable<ResponseI<UploadResponse> | null>[] = [];

        if (this.files['logo']) {
            observables.push(
                this.uploadImage(this.files['logo'], 'logo').pipe(
                    map((response) => {
                        if (response) {
                            advertiserEdited.logo_url = response.data.path;
                            this.formGroup.get('logo_url')?.setValue(response.data.path);
                        }
                        return response;
                    })
                )
            );
        }

        if (this.files['icon']) {
            observables.push(
                this.uploadImage(this.files['icon'], 'icon').pipe(
                    map((response) => {
                        if (response) {
                            advertiserEdited.icon_url = response.data.path;
                            this.formGroup.get('icon_url')?.setValue(response.data.path);
                        }
                        return response;
                    })
                )
            );
        }

        concat(...observables).subscribe({
            complete: () => {
                this.updateAdvertiser(advertiserEdited);
            },
            error: (error: HttpErrorResponse) => {
                this.loading = false;
                this.formGroup.enable();
                this.invianMessages.error(error.error?.message || error.message);
            },
        });
    }

    public openPreview(): void {
        this.matDialog.open(PreviewDialogComponent, {
            width: '100%',
            maxWidth: '700px',
            data: {
                logo_url: this.formGroup.get('logo_url')?.value,
                icon_url: this.formGroup.get('icon_url')?.value,
                color: {
                    primary_bg: this.formGroup.get('primaryColor')?.value,
                    secondary_bg: this.formGroup.get('secondaryColor')?.value,
                },
            } as Partial<Advertiser>,
        });
    }
}
