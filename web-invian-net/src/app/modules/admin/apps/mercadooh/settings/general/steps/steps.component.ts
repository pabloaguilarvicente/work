/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { ChangeDetectorRef, Component, EventEmitter, Input, Output, input } from '@angular/core';
import { FormGroup, FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FuseAlertComponent } from '@fuse/components/alert';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { Step, StepList } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { GeneralSettingsMercadoohService } from '@modules/admin/apps/mercadooh/settings/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { GeneralService } from '@shared/services/general.service';
import { cloneDeep } from 'lodash-es';
import { Subject } from 'rxjs';

@Component({
    selector: 'app-steps',
    templateUrl: './steps.component.html',
    imports: [
        FormsModule,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        MatTooltipModule,
        DragDropModule,
        TranslateModule,
        MatExpansionModule,
        InvianUploadComponent,
        FuseAlertComponent,
    ],
})
export class StepsComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() stepImages: Step[] = [];
    @Output() settingChange = new EventEmitter<Step[]>();
    readonly hasPlatform = input<boolean>(false);

    private resetUpload = new Subject<void>();

    public loading = false;
    public allowedTypes = ['image/jpeg'];

    /**
     * constructor
     */
    constructor(
        private changeRef: ChangeDetectorRef,
        private settingsService: GeneralSettingsMercadoohService,
        private fuseConfirmationService: FuseConfirmationService,
        private generalService: GeneralService,
        private invianConfirmation: InvianConfirmationService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private setImage(file: File, step?: Step): void {
        if (step?.image_url) {
            step.loading = true;
            const formData = new FormData();
            formData.append('file', file);
            this.settingsService.uploadStepImage(formData).subscribe({
                next: (response) => {
                    let previousFile = null;
                    this.stepImages.forEach((item) => {
                        if (item.id === step.id) {
                            previousFile = cloneDeep(item.image_url);
                            item.image_url = BaseUrl.format(response.data.path);
                        }
                    });
                    const params = [previousFile];
                    this.generalService.deleteFile(params).subscribe({
                        next: () => {
                            this.settingChange.emit(this.formatRequest(this.stepImages));
                            this.resetUpload.next();
                            step.loading = false;
                        },
                        error: () => {
                            this.resetUpload.next();
                            step.loading = false;
                        },
                    });
                },
                error: () => {
                    this.resetUpload.next();
                    step.loading = false;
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

                this.settingsService.uploadStepImage(formData).subscribe({
                    next: (response) => {
                        this.stepImages.push({
                            id: position,
                            image_url: BaseUrl.format(response.data.path),
                            title: [
                                { lang: 'es', text: '' },
                                { lang: 'en', text: '' },
                                { lang: 'pt', text: '' },
                            ],
                            list: [],
                        });
                        this.settingChange.emit(this.formatRequest(this.stepImages));
                        this.resetUpload.next();
                        this.loading = false;
                    },
                    error: () => {
                        this.deleteStepImage({ id: position });
                        this.loading = false;
                    },
                });
            };
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFileChange(files: File[], step?: Step): void {
        const filesUploaded = files;
        if (filesUploaded.length === 0) return;
        this.setImage(files[0], step);
    }

    public drop(event: CdkDragDrop<string[]>, list: any): void {
        moveItemInArray(list, event.previousIndex, event.currentIndex);
        this.platformSettingsForm?.markAsDirty();
    }

    public deleteStepItem(data: Step, item: StepList): void {
        this.invianConfirmation
            .delete()
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    data.list = data.list?.filter((list) => list.id !== item.id);
                    this.platformSettingsForm?.markAsDirty();
                }
            });
    }

    public addStepItem(data: Step): void {
        data.list?.push({
            id: new Date().getTime(),
            text_translations: [
                { lang: 'es', text: '' },
                { lang: 'en', text: '' },
                { lang: 'pt', text: '' },
            ],
        });
        this.platformSettingsForm?.markAsDirty();
    }

    public deleteStepImage(data: Step): void {
        const dialogRef = this.fuseConfirmationService.open();
        dialogRef.afterClosed().subscribe((response) => {
            if (response === 'confirmed') {
                data.eraseLoading = true;

                const image_url = BaseUrl.deleteHost(data.image_url || null);

                const params = [image_url];

                this.generalService.deleteFile(params).subscribe({
                    next: (response) => {
                        if (response?.success === 1) {
                            this.stepImages = this.stepImages.filter((item) => {
                                return item.id !== data.id;
                            });
                            this.settingChange.emit(this.formatRequest(this.stepImages));
                        } else {
                            console.warn(response);
                        }
                        data.eraseLoading = false;
                    },
                    error: () => {
                        data.eraseLoading = false;
                    },
                });
            }
        });
    }

    public formatRequest(stepImages: Step[]) {
        return stepImages.map((o) => ({
            id: o.id,
            image_url: o.image_url,
            title: o.title,
            list: o.list,
        }));
    }
}
