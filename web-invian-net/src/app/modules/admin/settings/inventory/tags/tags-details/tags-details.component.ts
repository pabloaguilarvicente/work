import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { TagChildComponent } from '@modules/admin/settings/inventory/tags/tags-details/tag-child/tag-child.component';
import { Tag } from '@modules/admin/settings/inventory/tags/tags.models';
import { TagsService } from '@modules/admin/settings/inventory/tags/tags.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-tags-details',
    templateUrl: './tags-details.component.html',
    imports: [
        MatTabsModule,
        MatButtonModule,
        MatProgressSpinner,
        MatSlideToggleModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
        TagChildComponent,
    ],
})
export class TagsDetailsComponent implements IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;
    private tag?: Tag;
    public subTagsLength = 0;
    public selectedTabIndex = 0;

    /**
     * Contructor
     */
    constructor(
        private tagsService: TagsService,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getTag();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Form Init
     */
    private formInit(): void {
        this.formGroup = new FormGroup({
            name: new FormControl<string | null>(null, [
                Validators.required,
                Validators.minLength(3),
                Validators.maxLength(150),
            ]),
            description: new FormControl<string | null>(null, [Validators.minLength(3), Validators.maxLength(250)]),
        });
    }

    /**
     * Get Tag
     */
    private getTag(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        this.tagsService.get(this.id).subscribe({
            next: (response) => {
                this.tag = response.data;
                this.setTag();
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Set Tag
     */
    private setTag(): void {
        if (!this.tag) {
            return;
        }
        this.formGroup.patchValue(this.tag);
        this.formGroup.enable();
    }

    /**
     * Add Tag
     */
    private addTag(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.tagsService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.formGroup.enable();
                this.selectedTabIndex = 1;
                this.id = response.data.id;
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    /**
     * Update Tag
     */
    private updateTag(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.tagsService.update(this.id, params).subscribe({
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

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formControls() {
        return this.formGroup.controls;
    }

    /**
     * Submit form
     */
    public submit(): void {
        trimForm(this.formGroup);

        if (this.id) {
            this.updateTag();
        } else {
            this.addTag();
        }
    }

    /**
     * Cancel edition or creation
     */
    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/inventory/tags', () => {
                this.getTag();
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.formGroup.markAsPristine();
                }
            });
    }

    /**
     * Alert User Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.formGroup?.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
