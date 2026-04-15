import { Component, EventEmitter, Input, input, Output } from '@angular/core';
import { FormGroup, FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Carousel } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { GeneralSettingsMercadoohService } from '@modules/admin/apps/mercadooh/settings/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { GeneralService } from '@shared/services/general.service';
import { cloneDeep } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'app-carrousel',
    templateUrl: './carrousel.component.html',
    imports: [
        FormsModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatIconModule,
        MatFormFieldModule,
        MatButtonModule,
        MatInputModule,
        TranslateModule,
        InvianUploadComponent,
        FuseAlertComponent,
    ],
})
export class CarrouselComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() carouselImages: Carousel[] = [];
    readonly hasPlatform = input<boolean>(false);

    public resetUpload = new Subject<void>();
    public loading = false;
    public allowedTypes: string[] = ['image/jpeg'];

    @Output() settingChange = new EventEmitter<Carousel[]>();

    /**
     * constructor
     */
    constructor(
        private settingsService: GeneralSettingsMercadoohService,
        private fuseConfirmationService: FuseConfirmationService,
        private generalService: GeneralService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setImage(file: File, carousel?: Carousel): void {
        if (carousel?.image_url) {
            carousel.loading = true;
            const formData = new FormData();
            formData.append('file', file);
            this.settingsService.uploadCarouselImage(formData).subscribe({
                next: (response) => {
                    let previousFile = null;
                    this.carouselImages.forEach((item) => {
                        if (item.id === carousel.id) {
                            previousFile = cloneDeep(item.image_url);
                            item.image_url = BaseUrl.format(response.data.path);
                        }
                    });
                    const params = [previousFile];
                    this.generalService.deleteFile(params).subscribe({
                        next: () => {
                            this.settingChange.emit(this.formatRequest(this.carouselImages));
                            this.resetUpload.next();
                            carousel.loading = false;
                        },
                        error: () => {
                            this.resetUpload.next();
                            carousel.loading = false;
                        },
                    });
                },
                error: () => {
                    this.resetUpload.next();
                    carousel.loading = false;
                },
            });
        } else {
            this.loading = true;
            const position = new Date().getTime();
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                const formData = new FormData();
                formData.append('file', file);
                this.settingsService.uploadCarouselImage(formData).subscribe({
                    next: (response) => {
                        this.carouselImages.push({
                            id: position,
                            image_url: BaseUrl.format(response.data.path),
                            title: [
                                { lang: 'es', text: '' },
                                { lang: 'en', text: '' },
                                { lang: 'pt', text: '' },
                            ],
                            subtitle: [
                                { lang: 'es', text: '' },
                                { lang: 'en', text: '' },
                                { lang: 'pt', text: '' },
                            ],
                        });
                        this.settingChange.emit(this.formatRequest(this.carouselImages));
                        this.resetUpload.next();
                        this.loading = false;
                    },
                    error: () => {
                        this.resetUpload.next();
                        this.loading = false;
                    },
                });
            };
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------
    public uploadOnClick($event: Event) {
        const inputElement = $event.target as HTMLInputElement;
        const file = inputElement.files?.[0];
        if (file) {
            this.onFileChange([file]);
        }
    }

    public onFileChange(files: File[], carousel?: Carousel): void {
        const filesUploaded = files;
        if (filesUploaded.length === 0) return;
        this.setImage(filesUploaded[0], carousel);
    }

    public deleteCarouselImage(data: Carousel): void {
        const dialogRef = this.fuseConfirmationService.open();
        dialogRef.afterClosed().subscribe((response) => {
            if (response === 'confirmed') {
                data.eraseLoading = true;
                const image_url = BaseUrl.deleteHost(data.image_url || null);
                const params = [image_url];
                this.generalService.deleteFile(params).subscribe({
                    next: () => {
                        this.carouselImages = this.carouselImages.filter((item) => item.id !== data.id);
                        this.settingChange.emit(this.formatRequest(this.carouselImages));
                        data.eraseLoading = false;
                    },
                    error: () => {
                        data.eraseLoading = false;
                    },
                });
            }
        });
    }

    public formatRequest(carouselImages: Carousel[]) {
        return carouselImages.map((o) => ({
            id: o.id,
            image_url: o.image_url,
            title: o.title,
            subtitle: o.subtitle,
        }));
    }
}
