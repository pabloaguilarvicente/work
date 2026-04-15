/* eslint-disable @typescript-eslint/no-explicit-any */
import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass, NgTemplateOutlet } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import {
    Files,
    FileTypes,
    MediaMaxLength,
    typeImage,
    typeVideo,
    typeZip,
} from '@invian/components/media-files/media-files.models';
import { PrevizualitationConfig } from '@invian/components/previewer-selector/previewer-selector.model';
import { InvianSelectorWithPreviewComponent } from '@invian/components/selector-with-preview/selector-with-preview.component';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { RequestArtTemporary } from '@modules/admin/apps/nucleooh/requests/requests.model';
import { TemporaryArt } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.model';
import { OpportunitiesArtsService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/arts/opportunities-arts.service';
import { PreviewArt } from '@modules/admin/cms/arts/arts.model';
import { NucleoohRequestArtTemporary } from '@modules/nucleooh/requests/requests.model';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { ServiceParams } from '@shared/models/query-params';
import { map, Observable, of, switchMap } from 'rxjs';

/**
 * Input data for the UploadArtDialogComponent
 */
export interface UploadArtDialogData {
    /**
     * Art that is going to be replaced
     */
    replaceArt?: NucleoohRequestArtTemporary | RequestArtTemporary | TemporaryArt;
    /**
     * Add more arts to a sequence or carousel
     */
    addMoreArtsTo?: {
        /**
         * The id of the sequence or carousel
         */
        id: number;

        /**
         * The name of the sequence or carousel
         */
        name: string;

        /**
         * The description of the sequence or carousel
         */
        description: string | null;

        /**
         * The type of the art
         */
        type: 'sequence' | 'carousel';
    };

    type?: 'simple' | 'carousel' | 'sequence';
    allowedFileTypes?: string[];
    allowMultipleWhenTypeIsSimple?: boolean;
    existingArts?: {
        show: boolean;
        serviceParams: ServiceParams;
        previewConfig: PrevizualitationConfig;
    };
    viewDescription?: boolean;
    composedArt?: TemporaryArt;
}

export interface UploadArtDialogResponse {
    arts: FormGroup[];
    formGroup: FormGroup;
    existingArts?: number[];
}

@Component({
    selector: 'app-upload-art-dialog',
    templateUrl: './upload-art-dialog.component.html',
    imports: [
        NgClass,
        NgTemplateOutlet,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        DragDropModule,
        MatDialogModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianFileTypePipe,
        InvianMediaFilesComponent,
        InvianUploadComponent,
        InvianFileSizesPipe,
        InvianFormSelectFieldComponent,
        InvianFileDecorationPipe,
        InvianDurationPipe,
        InvianSelectorWithPreviewComponent,
    ],
})
export class UploadArtDialogComponent implements OnInit {
    public arts: FormGroup[] = [];
    public mediaMaxLength = MediaMaxLength;
    public loading = false;
    public allowedTypes: string[] = [...typeImage, ...typeVideo, ...typeZip];
    public fileTypes: typeof FileTypes = FileTypes;
    public formGroup: FormGroup;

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

    private existingArtsAdded?: number[];

    private composedArtChanged = false;

    /**
     * Constructor
     */
    constructor(
        @Inject(MAT_DIALOG_DATA) public data: UploadArtDialogData | null,
        private matDialogRef: MatDialogRef<UploadArtDialogComponent, UploadArtDialogResponse>,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private opportunityArtsService: OpportunitiesArtsService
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
        if (this.data?.allowedFileTypes && this.data.allowedFileTypes.length > 0) {
            this.allowedTypes = [...this.data.allowedFileTypes];
        }

        if (this.data?.addMoreArtsTo) {
            this.formGroup.patchValue({
                name: this.data.addMoreArtsTo.name,
                type: this.data.addMoreArtsTo.type,
            });
            this.formGroup.disable();
        }

        if (this.data?.type) {
            this.formGroup.controls['type'].setValue(this.data.type);
            this.formGroup.controls['type'].disable();
        }

        if (this.data?.composedArt?.name) {
            this.formGroup.controls['name'].setValue(this.data.composedArt.name);
            this.formGroup.controls['name'].disable();

            this.onExistingComposedArt(this.data.composedArt);
        }
    }

    private onExistingComposedArt(art: TemporaryArt): void {
        this.loading = true;

        this.opportunityArtsService
            .getTemporaryGroupedArts({
                parent_arts_temporary: [art.id],
            })
            .pipe(
                switchMap((obj) => {
                    const requests$ = obj.data.map((item) => {
                        if (!item.art_temporary.path) return of(null);
                        return Files.urlToFile(BaseUrl.format(item.art_temporary.path), item.art_temporary.name);
                    });

                    return sendObservablesInSequence(requests$).pipe(
                        map((response) => {
                            return {
                                files: response.filter((file) => file !== null) as File[],
                                names: obj.data.map((item) => item.art_temporary.name),
                            };
                        })
                    );
                })
            )
            .subscribe({
                next: (response) => {
                    this.add(response.files, response.names);
                    this.formGroup.markAsPristine();
                    this.loading = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private add(files: File[], names?: string[]): void {
        // If the user wants to replace an art, we need to reset the arts array because we are replacing the art
        if (this.data?.replaceArt) this.arts = [];

        files.forEach((file, index) => {
            if (!Files.validateFileType(file, this.allowedTypes)) {
                const fileExtension = Files.getExtension(file.name) ?? '';

                this.invianMessages.open({
                    message: 'file.not_allowed',
                    value: fileExtension.slice(1).toUpperCase(),
                    type: 'warning',
                });
                return;
            }

            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                this.newArt(file, reader.result as string).subscribe((formGroup) => {
                    if (names && names[index]) {
                        formGroup.controls['name'].setValue(names[index]);
                    }
                    this.arts.push(formGroup);
                });
            };
        });
    }

    public onSelectedChange(event?: PreviewArt[]): void {
        if (!event || event?.length === 0) return;

        event = event.filter((art) => {
            if (this.existingArtsAdded?.includes(art.id)) return false;
            return true;
        });

        if (event.length === 0) return;

        if (!this.existingArtsAdded) {
            this.existingArtsAdded = [];
        }

        this.existingArtsAdded.push(...event.map((art) => art.id));

        event.forEach((art) => {
            const formGroup = new FormGroup({
                path: new FormControl<string>(art.path),
                name: new FormControl<string>(art.name),
                duration: new FormControl<number>(art.duration),
                type: new FormControl<FileTypes | null>({
                    value: art.type,
                    disabled: true,
                }),
                file: new FormControl<any>({
                    type: Files.getMimeType(art.path),
                    size: art.size,
                }),
                id: new FormControl<number>(art.id),
            });

            formGroup.controls['name'].disable();
            formGroup.controls['duration'].disable();

            this.arts.push(formGroup);
        });
    }

    private newArt(file: File, path: string): Observable<FormGroup> {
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
                    type: new FormControl<FileTypes | null>({
                        value: Files.getType(file.name),
                        disabled: true,
                    }),
                    path: new FormControl<string>(path),
                    id: new FormControl<number>(0),
                });
            })
        );
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formsValid() {
        const condition = this.arts.every((art) => !art.invalid);

        if (this.data?.addMoreArtsTo) return condition;

        if (this.data?.type === 'simple') {
            return condition;
        }

        if (this.formGroup.value.type === 'simple') {
            return condition && !this.formGroup.controls['type'].invalid;
        }

        if (this.formGroup.enabled) {
            return condition && !this.formGroup.invalid;
        }

        if (this.data?.composedArt) {
            return condition && this.composedArtChanged;
        }
        return condition;
    }

    public onFileChange(data: File[]): void {
        if (data.length === 0) return;
        if (this.data?.composedArt) {
            this.composedArtChanged = true;
        }
        this.add(data);
    }

    public deleteArt(index: number): void {
        this.arts.splice(index, 1);
    }

    public cancel() {
        if (!this.formsValid || this.arts.length > 0) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.arts = [];
                        this.matDialogRef.close();
                    }
                });
        } else {
            this.arts = [];
            this.matDialogRef.close();
        }
    }

    public drop(event: CdkDragDrop<any>) {
        moveItemInArray(this.arts, event.previousIndex, event.currentIndex);
    }

    public save(): void {
        if (!this.formsValid) return;

        this.loading = true;

        this.matDialogRef.close({
            arts: this.arts.filter((art) => art.controls['id'].value === 0),
            formGroup: this.formGroup,
            existingArts: this.existingArtsAdded,
        });
    }

    public addArt(): void {
        this.arts.push(
            new FormGroup({
                file: new FormControl<File | null>(null),
                name: new FormControl<string | null>(null, [Validators.minLength(3), Validators.required]),
                description: new FormControl<string | null>(null, [Validators.minLength(3)]),
                duration: new FormControl<number | null>(10, [Validators.min(1)]),
                type: new FormControl<FileTypes | null>(null),
                path: new FormControl<string | null>(null),
                id: new FormControl<number>(0),
            })
        );
    }
}
