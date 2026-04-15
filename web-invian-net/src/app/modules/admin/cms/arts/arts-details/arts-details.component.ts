/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute } from '@angular/router';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { InvianDurationPipe } from '@invian/pipes/duration/duration.pipe';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Art } from '@modules/admin/cms/arts/arts.model';
import { ArtsService } from '@modules/admin/cms/arts/arts.service';
import { TranslateModule } from '@ngx-translate/core';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Subject } from 'rxjs/internal/Subject';

@Component({
    selector: 'app-arts-details',
    templateUrl: './arts-details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianMediaFilesComponent,
        InvianFileDecorationPipe,
        InvianFileSizesPipe,
        InvianDurationPipe,
        InvianCreatorUpdaterInfoComponent,
    ],
})
export class ArtsDetailsComponent {
    public formGroup!: FormGroup;
    private id!: number;
    public art?: Art;
    public clickedToOpen = new Subject<void>();
    public creatorUpdater: CreatorUpdaterMap | null = null;
    public fileTypes: typeof FileTypes = FileTypes;

    /**
     * Contructor
     */
    constructor(
        private activatedRoute: ActivatedRoute,
        private artsService: ArtsService,
        private invianMessages: InvianMessagesService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activatedRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getArt();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            duration: new FormControl<number>(0, [Validators.required]),
        });
    }

    private getArt(): void {
        this.formGroup.disable();
        this.artsService.getArt(this.id!).subscribe({
            next: (response) => {
                this.art = response.data;
                this.setArt();
                this.generateObjects(this.art);

                Files.getVideoDuration(response.data.path!).subscribe((duration) => {
                    this.formGroup.controls['duration'].addValidators([
                        Validators.min(response.data.duration === 0 ? 0 : 1),
                        Validators.max(duration),
                    ]);
                    this.formGroup.controls['duration'].updateValueAndValidity();
                });
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private generateObjects(obj: any): void {
        this.creatorUpdater = {
            creator: {
                id: obj.created_by,
                date: obj.created_at,
            },
            updater: {
                id: obj.updated_by,
                date: obj.updated_at,
            },
        };
    }

    private setArt(): void {
        this.formGroup.setValue({
            name: this.art?.name,
            duration: this.art?.duration,
        });
        this.formGroup.enable();

        if (this.art?.campaigns && this.art?.campaigns > 0) {
            this.formGroup.controls['duration'].disable();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    public download(): void {
        if (!this.art?.path) return;

        let path = this.art.path;

        if (this.art.type === FileTypes.html) path = Files.htmlToZip(path);

        Files.download(BaseUrl.format(path), this.art.name);
    }

    public open(): void {
        this.clickedToOpen.next();
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/cms/arts', () => {
                this.getArt();
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
    }

    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.artsService.updateArt(this.id!, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.formGroup.enable();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }
}
