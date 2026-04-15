import { Component, OnInit } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { FuseAlertComponent } from '@fuse/components/alert';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { Serie } from '@modules/admin/settings/general/series/series.model';
import { SeriesService } from '@modules/admin/settings/general/series/series.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-series-details',
    templateUrl: './series-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        FuseAlertComponent,
        InvianHeaderDetailsComponent,
        InvianValidationErrorPipe,
    ],
})
export class SeriesDetailsComponent implements IDeactivateComponent, OnInit {
    public id?: number;
    public currentData?: Serie;
    public formGroup!: FormGroup;
    public maxInitial = 0;
    public loading = false;
    public editingWarning = false;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private invianMessages: InvianMessagesService,
        private seriesService: SeriesService,
        private invianConfirmation: InvianConfirmationService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.editingWarning = true;
                this.getSerie();
            }
        });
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
            prefix: new FormControl<string | null>(null, [Validators.required]),
            length: new FormControl<number | null>(null, [
                Validators.required,
                Validators.min(6),
                Validators.max(10),
                InvianValidators.isInteger,
            ]),
            initial: new FormControl<number | null>(null, [
                Validators.required,
                Validators.min(1),
                InvianValidators.isInteger,
            ]),
        });
    }

    private getSerie(): void {
        if (!this.id) return;

        this.seriesService.get(this.id).subscribe({
            next: (response) => {
                this.currentData = response.data;
                this.formGroup.patchValue(response.data);
                this.formGroup.markAsPristine();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public get formatCodeLength(): number[] {
        let length = this.formGroup.controls['length'].value;
        if (length > 10) length = 10;
        if (this.formGroup.controls['initial'].value) {
            let initialLength = this.formGroup.controls['initial'].value.toString().length;
            if (initialLength > length) initialLength = length;
            return Array.from({ length: length - initialLength }, (_, i) => i + 1);
        }
        return Array.from({ length: length }, (_, i) => i + 1);
    }

    public updatePrefix(): void {
        const name = this.formGroup.controls['name'].value;

        if (!name) return;

        const words = name.split(' ');

        let prefix = '';

        words.forEach((word: string) => {
            prefix += word.substring(0, 1);
        });

        this.formGroup.controls['prefix'].setValue(prefix.toUpperCase());
    }

    public updateInitial(): void {
        const length = this.formGroup.controls['length'].value;

        if (!length) return;

        const maxValue = Math.pow(10, length) - 1;

        this.formGroup.controls['initial'].setValidators([
            Validators.required,
            Validators.min(1),
            Validators.max(maxValue),
            InvianValidators.isInteger,
        ]);

        this.formGroup.controls['initial'].updateValueAndValidity();
        this.maxInitial = maxValue;
    }

    public submit(): void {
        if (this.loading || this.formGroup.invalid || !this.formGroup.dirty) {
            return;
        }

        this.loading = true;
        this.formGroup.disable();

        if (this.id) {
            this.seriesService.edit(this.id, this.formGroup.getRawValue()).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.formGroup.enable();
                    this.currentData = response.data;
                    this.loading = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
        } else {
            this.seriesService.create(removeNulls(this.formGroup.getRawValue())).subscribe({
                next: (response) => {
                    this.invianMessages.success(response.message);
                    this.formGroup.markAsPristine();
                    this.formGroup.enable();
                    this.router.navigate(['/settings/general/series']);
                    this.loading = false;
                },
                error: () => {
                    this.loading = false;
                },
            });
        }
    }

    public cancel(): void {
        if (this.formGroup.dirty) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((response) => {
                    if (response === 'confirmed') {
                        if (this.id) {
                            this.getSerie();
                        } else {
                            this.formGroup.markAsPristine();
                            this.router.navigate(['/settings/general/series/details']);
                        }
                    }
                });
        } else {
            this.formGroup.markAsPristine();
            this.router.navigate(['/settings/general/series']);
        }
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
