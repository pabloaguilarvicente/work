/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import {
    FileTypes,
    Files,
    MediaMaxLength,
    typeImage,
    typeVideo,
    typeZip,
} from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subscription, concat, map } from 'rxjs';

@Component({
    selector: 'app-arts-upload',
    templateUrl: './arts-upload.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        DragDropModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianUploadComponent,
        InvianMediaFilesComponent,
        InvianFileTypePipe,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
    ],
})
export class ArtsUploadComponent implements OnInit, OnDestroy {
    private subscriptionInvianUpload!: Subscription;

    public allowedTypes: string[] = [...typeImage, ...typeVideo, ...typeZip];
    public artsFormGroup: FormGroup[] = [];
    public fileTypes: typeof FileTypes = FileTypes;
    public formGroup: FormGroup;
    public loading = false;
    public mediaMaxLength = MediaMaxLength;
    public parentArtId: number | null = null;

    public typeSettings: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: 'description',
        },
        dataSource: [
            {
                id: 'simple',
                name: 'simple.label',
                description: 'simple.arts',
            },
            {
                id: 'carousel',
                name: 'carousel.label',
                description: 'carousel.arts',
            },
            {
                id: 'sequence',
                name: 'sequence.label',
                description: 'sequence.arts',
            },
        ],
    };

    /**
     * constructor
     */
    constructor(
        private invianUploadingService: InvianUploadingService,
        private router: Router,
        private artsService: ArtsService,
        private invianMessages: InvianMessagesService
    ) {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            type: new FormControl<string>('simple', [Validators.required]),
        });
    }

    ngOnInit(): void {
        this.subscriptionInvianUpload = this.invianUploadingService.uploadFinished$.subscribe((uploadFiles) => {
            if (!uploadFiles || uploadFiles.id !== '/cms/arts') {
                return;
            }

            if (this.formGroup.get('type')?.value === 'simple') {
                this.subscriptionInvianUpload.unsubscribe();
                this.router.navigate(['/cms/arts']);
                return;
            }

            const observables: Observable<ResponseI<any>>[] = [];

            uploadFiles.filesUpload.forEach((file, index) => {
                if (!file.response || file.status !== ProcessStatus.SUCCESS) return;

                const body = {
                    parent_arts_id: this.parentArtId!,
                    arts_id: file.response.data.id,
                    position: index + 1,
                };

                observables.push(this.artsService.groupArts(body));
            });

            concat(...observables).subscribe({
                complete: () => {
                    this.subscriptionInvianUpload.unsubscribe();
                    this.router.navigate(['/cms/arts']);
                },
            });
        });
    }

    ngOnDestroy(): void {
        if (this.loading) return;
        this.subscriptionInvianUpload.unsubscribe();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private addFile(files: File[]): void {
        for (const key in files) {
            if (Object.prototype.hasOwnProperty.call(files, key)) {
                const file: File = files[key];

                // Validate file type
                if (!Files.validateFileType(file, this.allowedTypes)) {
                    const fileExtension = Files.getExtension(file.name) ?? '';
                    this.invianMessages.open({
                        message: 'file.not_allowed',
                        value: fileExtension.slice(1).toUpperCase(),
                        type: 'warning',
                    });
                    continue;
                }

                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => {
                    this.newArtFormGroup(file, reader.result as string).subscribe((formGroup) => {
                        this.artsFormGroup.push(formGroup);
                    });
                };
            }
        }
    }

    private newArtFormGroup(file: File, path: string): Observable<FormGroup> {
        const isVideo = Files.getType(file.name) === FileTypes.video;

        return Files.getVideoDuration(path, file.name).pipe(
            map((duration) => {
                return new FormGroup({
                    file: new FormControl<File>(file),
                    name: new FormControl<string>(Files.getFilename(file.name) ?? '', [Validators.minLength(3)]),
                    description: new FormControl<string | null>(null, [Validators.minLength(3)]),
                    duration: new FormControl<number>(isVideo ? duration : 10, [
                        Validators.min(1),
                        Validators.max(duration),
                    ]),
                    path: new FormControl<string>(path),
                });
            })
        );
    }

    private createSimpleArt(): void {
        const formDatas: FormData[] = [];

        this.artsService
            .createArt({
                name: this.formGroup.get('name')?.value,
                type: this.formGroup.get('type')?.value,
            })
            .subscribe((response) => {
                this.artsFormGroup.forEach((each) => {
                    each.disable();

                    const art = each.value;
                    const formData = new FormData();

                    formData.append('file', art.file);
                    formData.append('name', art.name || Files.getFilename(art.file.name));
                    formData.append('duration', art.duration.toString());

                    formDatas.push(formData);
                });

                this.parentArtId = response.data.id;
                this.invianUploadingService.uploadFilesNext = {
                    route: '/arts',
                    formData: formDatas,
                    listenerRoute: '/cms/arts',
                };
            });
    }

    private createGroupedArt(): void {
        const formDatas: FormData[] = [];

        this.artsFormGroup.forEach((each) => {
            each.disable();

            const art = each.value;
            const formData = new FormData();

            formData.append('file', art.file);
            formData.append('name', art.name || Files.getFilename(art.file.name));
            formData.append('duration', art.duration.toString());

            formDatas.push(formData);
        });

        this.invianUploadingService.uploadFilesNext = {
            route: '/arts',
            formData: formDatas,
            listenerRoute: '/cms/arts',
        };
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formsValid() {
        return (
            (this.formGroup.get('type')?.value === 'simple' && this.artsFormGroup.every((art) => !art.invalid)) ||
            (this.formGroup.get('type')?.value !== 'simple' &&
                !this.formGroup.invalid &&
                this.artsFormGroup.every((art) => !art.invalid))
        );
    }

    public delete(index: number): void {
        this.artsFormGroup.splice(index, 1);
    }

    public onFileChange(data: File[]): void {
        if (data.length === 0) return;
        this.addFile(data);
    }

    public save(): void {
        if (this.artsFormGroup.length === 0) return;

        this.loading = true;

        this.formGroup.disable();

        if (this.formGroup.get('type')?.value !== 'simple') {
            this.createSimpleArt();
        } else {
            this.createGroupedArt();
        }
    }

    public drop(event: CdkDragDrop<any>) {
        moveItemInArray(this.artsFormGroup, event.previousIndex, event.currentIndex);
    }

    public addArt(): void {
        this.artsFormGroup.push(
            new FormGroup({
                file: new FormControl<File | null>(null),
                name: new FormControl<string | null>(null, [Validators.minLength(3), Validators.required]),
                description: new FormControl<string | null>(null, [Validators.minLength(3)]),
                duration: new FormControl<number | null>(10, [Validators.min(1)]),
                path: new FormControl<string | null>(null),
            })
        );
    }
}
