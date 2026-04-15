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
import { Experience, ExperienceGroup, Step } from '@modules/admin/apps/mercadooh/settings/general/general.model';
import { GeneralSettingsMercadoohService } from '@modules/admin/apps/mercadooh/settings/general/general.service';
import { TranslateModule } from '@ngx-translate/core';
import { GeneralService } from '@shared/services/general.service';
import { set } from 'lodash-es';

@Component({
    selector: 'app-experiences',
    templateUrl: './experiences.component.html',
    imports: [
        FormsModule,
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatFormFieldModule,
        MatInputModule,
        MatExpansionModule,
        MatProgressSpinnerModule,
        DragDropModule,
        TranslateModule,
        InvianUploadComponent,
        FuseAlertComponent,
    ],
})
export class ExperiencesComponent {
    @Input() platformSettingsForm?: FormGroup;
    @Input() experienceGroup?: ExperienceGroup;
    @Output() settingChange = new EventEmitter<ExperienceGroup>();
    readonly hasPlatform = input<boolean>(false);

    public loading = false;
    public allowedTypes = ['image/jpeg'];

    constructor(
        private changeRef: ChangeDetectorRef,
        private settingsService: GeneralSettingsMercadoohService,
        private fuseConfirmationService: FuseConfirmationService,
        private generalService: GeneralService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formatRequest(experienceImages: Experience[]) {
        return experienceImages.map((o) => ({
            id: o.id,
            image_url: o.image_url,
            text_translations: o.text_translations,
        }));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFileChange(files: File[]): void {
        if (files.length === 0) return;
        this.setImage(files[0]);
    }

    public addExperience(): void {
        const position = new Date().getTime();
        const reader = new FileReader();
        this.experienceGroup?.experiences?.push({
            id: position,
            image_url: reader.result as string,
            text_translations: [
                { lang: 'es', text: '' },
                { lang: 'en', text: '' },
                { lang: 'pt', text: '' },
            ],
        });
        this.platformSettingsForm?.markAsDirty();
    }

    public setImage(file: File): void {
        this.loading = true;
        const position = new Date().getTime();
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            this.changeRef.detectChanges();

            const formData = new FormData();
            formData.append('file', file);

            this.settingsService.uploadExperienceImage(formData).subscribe({
                next: (response) => {
                    this.experienceGroup?.experiences!.push({
                        id: position,
                        image_url: BaseUrl.format(response.data.path),
                        text_translations: [
                            { lang: 'es', text: '' },
                            { lang: 'en', text: '' },
                            { lang: 'pt', text: '' },
                        ],
                    });
                    this.settingChange.emit(
                        set(
                            this.experienceGroup!,
                            'experiences',
                            this.formatRequest(this.experienceGroup!.experiences!)
                        )
                    );
                    this.loading = false;
                },
            });
        };
    }

    public onFileChangeExperiences(files: File[], step: Experience): void {
        const filesUploaded = files;
        if (filesUploaded.length === 0) return;

        const formData = new FormData();
        formData.append('file', files[0]);
        step.loading = true;
        this.settingsService.uploadExperienceImage(formData).subscribe({
            next: (response) => {
                const previousFile = step.image_url;
                step.image_url = BaseUrl.format(response.data.path);
                this.settingChange.emit(
                    set(this.experienceGroup!, 'experiences', this.formatRequest(this.experienceGroup!.experiences!))
                );
                step.loading = false;

                const params = [previousFile];
                this.generalService.deleteFile(params).subscribe({
                    next: () => {
                        step.loading = false;
                    },
                });
            },
            error: () => {
                step.loading = false;
            },
        });
    }

    public deleteExperience(data: Step): void {
        const dialogRef = this.fuseConfirmationService.open();
        dialogRef.afterClosed().subscribe((response) => {
            if (response === 'confirmed') {
                data.eraseLoading = true;

                const image_url = BaseUrl.deleteHost(data.image_url || null);

                const params = [image_url];

                this.generalService.deleteFile(params).subscribe({
                    next: (response) => {
                        if (response?.success === 1) {
                            this.experienceGroup = set(
                                this.experienceGroup!,
                                'experiences',
                                this.experienceGroup?.experiences?.filter((item) => {
                                    return item.id !== data.id;
                                })
                            );
                            this.settingChange.emit(
                                set(
                                    this.experienceGroup!,
                                    'experiences',
                                    this.formatRequest(this.experienceGroup.experiences!)
                                )
                            );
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

    public drop(event: CdkDragDrop<string[]>, list: Experience[]): void {
        moveItemInArray(list, event.previousIndex, event.currentIndex);
        this.platformSettingsForm?.markAsDirty();
    }
}
