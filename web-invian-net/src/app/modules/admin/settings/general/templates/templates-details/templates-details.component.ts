import { CdkDragDrop, DragDropModule, moveItemInArray } from '@angular/cdk/drag-drop';
import { NgClass } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { Files, typeImage } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InstructionsTemplatesComponent } from '@modules/admin/settings/general/templates/templates-details/instructions-templates/instructions-templates.component';
import { PreviewImage, Template } from '@modules/admin/settings/general/templates/templates.models';
import { TemplatesService } from '@modules/admin/settings/general/templates/templates.service';
import { TranslateModule } from '@ngx-translate/core';
import { Field } from '@shared/components/fields/fields.model';
import { randomId } from '@shared/functions/randomId';
import { ResponseI } from '@shared/models/response.models';
import { UploadFile } from '@shared/models/upload-file.models';
import { get, set } from 'lodash-es';
import { Observable, forkJoin } from 'rxjs';

@Component({
    selector: 'app-templates-details',
    templateUrl: './templates-details.component.html',
    imports: [
        NgClass,
        FormsModule,
        ReactiveFormsModule,
        DragDropModule,
        MatButtonModule,
        MatInputModule,
        MatProgressSpinnerModule,
        MatFormFieldModule,
        MatTabsModule,
        MatTableModule,
        MatTooltipModule,
        MatIconModule,
        MatCheckboxModule,
        MatSelectModule,
        TranslateModule,
        InvianValidationErrorPipe,
        InvianUploadComponent,
        InvianMediaFilesComponent,
        InvianHeaderDetailsComponent,
        InstructionsTemplatesComponent,
        InvianFormSelectFieldComponent,
    ],
})
export class TemplatesDetailsComponent implements OnInit {
    private template?: Template;

    public id?: number;
    public formGroup!: FormGroup;
    public loading = false;
    public instructions = 0;

    public allowedTypes = [...typeImage];
    public previewImages: PreviewImage[] = [];
    private files = new Map<number, File>();

    public fields: Field[] = [];
    public displayedColumns = ['name', 'type', 'validators'];

    public fieldTypes = [
        {
            value: 'validator',
            label: 'Validator',
        },
        {
            value: 'input',
            label: 'Input',
        },
        {
            value: 'textarea',
            label: 'Textarea',
        },
        {
            value: 'select',
            label: 'Select',
        },
        {
            value: 'range',
            label: 'Range',
        },
    ];

    public validatorTypes = [
        {
            value: 'number',
            label: 'Number',
        },
        {
            value: 'string',
            label: 'String',
        },
        {
            value: 'array',
            label: 'Array',
        },
    ];

    public fileTypesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        dataSource: [
            {
                id: 'image',
                name: 'Image',
            },
            {
                id: 'video',
                name: 'Video',
            },
        ],
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private invianMessages: InvianMessagesService,
        private templateService: TemplatesService
    ) {
        this.initForm();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
            }
        });
    }

    ngOnInit(): void {
        if (this.id) this.getTemplate();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private initForm(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string>('', [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string>('', [Validators.minLength(3), Validators.maxLength(250)]),
            file_types: new FormControl<string[]>({ value: [], disabled: true }),
        });
    }

    /**
     * Get template data from the API
     * @param id : number - Id of the template to get
     */
    private getTemplate(): void {
        this.loading = true;

        this.templateService.find(this.id!).subscribe({
            next: (response) => {
                this.template = response.data;
                this.setTemplate();
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    /**
     * Set template data in the form
     */
    private setTemplate() {
        this.formGroup.controls['name'].setValue(this.template?.name);
        this.formGroup.controls['description'].setValue(this.template?.description);
        this.formGroup.controls['file_types'].setValue(this.template?.file_types);

        this.fields = get(this.template, 'options.fields', []);

        this.previewImages = get(this.template, 'options.preview_images', []);

        this.loading = false;
    }

    private uploadTemplates(): void {
        const filesUpload$: Observable<ResponseI<UploadFile>>[] = [];

        this.files.forEach((file, key) => {
            filesUpload$.push(this.uploadTemplatePreview(file, this.template!, key));
        });

        if (filesUpload$.length === 0) return;

        forkJoin(filesUpload$).subscribe({
            next: (response) => {
                response.forEach((res) => {
                    const id = parseInt(Files.getFilename(res.data.path));
                    this.previewImages.find((preview) => preview.id === id)!.path = res.data.path;
                });

                this.saveTemplate();
            },
        });
    }

    /**
     * Create a form data and upload the file to the server
     * @param file : File to upload
     * @param template : Template - Template where the file belongs to
     * @param previewId : number : Id of the preview image
     * @returns Observable<ResponseI<PreviewImage>> : Observable of the response of the upload
     */
    private uploadTemplatePreview(
        file: File,
        template: Template,
        previewId: number
    ): Observable<ResponseI<UploadFile>> {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('template_id', template.id.toString());
        formData.append('client_id', template.client.id.toString());
        formData.append('name', previewId + (Files.getExtension(file.name) ?? ''));

        return this.templateService.uploadTemplatePreview(formData);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handle upload files and push files into files array
     * @param files : FileList - File list uploaded
     */
    public onEventFileUpload(files: File[]): void {
        if (files.length === 0) return;

        for (const key in files) {
            const file: File = files[key];
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onload = () => {
                const id = randomId();

                this.previewImages.push({
                    id: id,
                    path: reader.result as string,
                    type: Files.getTypeOfMimeType(file.type),
                    is_main: false,
                });

                this.files.set(id, file);
            };
        }

        this.formGroup.markAsDirty();
    }

    /**
     * Handle save event
     */
    public submit(): void {
        if (this.loading || this.formGroup.invalid || !this.formGroup.dirty || !this.id || !this.template) {
            return;
        }

        this.loading = true;

        if (this.files.size > 0) {
            this.uploadTemplates();
            return;
        }

        this.saveTemplate();
    }

    private saveTemplate(): void {
        if (!this.id) return;

        const value = this.formGroup.value;

        set(value, 'options.fields', this.fields);
        set(value, 'options.preview_images', this.previewImages);

        this.templateService.update(this.id, value).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.router.navigate(['/settings/general/templates']);
                this.loading = false;
            },
            error: () => {
                this.loading = false;
            },
        });
    }

    public onDeleteImage(data: PreviewImage): void {
        this.files.delete(data.id);
        this.previewImages = this.previewImages.filter((preview) => preview.id !== data.id);
        this.formGroup.markAsDirty();
    }

    public drop(event: CdkDragDrop<PreviewImage[]>): void {
        moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
        this.formGroup.markAsDirty();
    }

    /**
     * Handle cancel event
     */
    public cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.router.navigate(['settings/general/templates']);
                    }
                });
        } else {
            this.router.navigate(['settings/general/templates']);
        }
    }
}
