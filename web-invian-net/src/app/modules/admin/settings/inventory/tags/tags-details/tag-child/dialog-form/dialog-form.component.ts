import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { InvianCloseDialog } from '@shared/functions/close-dialog';
import { trimForm } from '@shared/functions/trimForm';

interface DataModel {
    tagId: number;
    tagChildId?: number;
}

@Component({
    selector: 'app-dialog-form',
    templateUrl: './dialog-form.component.html',
    imports: [
        MatButtonModule,
        MatDialogModule,
        MatProgressSpinnerModule,
        FormsModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianValidationErrorPipe,
    ],
})
export class DialogFormComponent extends InvianCloseDialog<DialogFormComponent> implements OnInit {
    public formGroup!: FormGroup;
    private dataTagChildren?: Tag | null;

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<DialogFormComponent>,
        @Inject(MAT_DIALOG_DATA) public data: DataModel,
        private tagsService: TagsService,
        private invianMessages: InvianMessagesService
    ) {
        super();
    }

    ngOnInit(): void {
        this.formInit();

        if (this.data.tagChildId) {
            this.getSubTagData();
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });

        this.onBeforeClose();
    }

    /**
     * Subscription at closing
     */
    private onBeforeClose(): void {
        this.beforeClose().subscribe(() => {
            this.onCloseDialog();
        });
    }

    /**
     * Get subtag data
     */
    private getSubTagData(): void {
        if (!this.data.tagChildId) {
            return;
        }
        this.formGroup.disable();
        this.tagsService.get(this.data.tagChildId).subscribe({
            next: (response) => {
                this.dataTagChildren = response.data;
                this.setTag();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Set subtag data
     */
    private setTag(): void {
        if (!this.dataTagChildren) {
            return;
        }
        this.formGroup.patchValue(this.dataTagChildren);
        this.formGroup.enable();
    }

    /**
     * Add subtag
     */
    private addTag(): void {
        const params = this.formGroup.getRawValue();
        params.parent_id = this.data.tagId;

        this.tagsService.create(params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.cancel(true);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Update subtag
     *
     */
    private updateTag(): void {
        if (!this.data.tagChildId) {
            return;
        }
        const params = this.formGroup.getRawValue();
        this.tagsService.update(this.data.tagChildId, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.cancel(true);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Close dialog
     * @param value : boolean - Close dialog
     */
    private cancel(value?: boolean): void {
        this.matDialogRef.close(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close dialog
     */
    public onCloseDialog(): void {
        this.closeDialog(this.formGroup);
    }

    /**
     * Submit form
     */
    public submit(): void {
        trimForm(this.formGroup);
        this.formGroup.disable();

        if (this.data.tagChildId) {
            this.updateTag();
        } else {
            this.addTag();
        }
    }

    /**
     * Get form controls
     */
    public get formControls() {
        return this.formGroup.controls;
    }
}
