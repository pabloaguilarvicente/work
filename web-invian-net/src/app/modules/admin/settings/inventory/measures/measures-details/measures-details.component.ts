import { AsyncPipe, NgClass, NgStyle } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ActivatedRoute, Router } from '@angular/router';
import { IDeactivateComponent } from '@core/auth/guards/deactivate.guard';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { Dimension } from '@modules/admin/apps/smart_player/settings/licences/licences.model';
import { Measure, aspectRatiosData, measuresData } from '@modules/admin/settings/inventory/measures/measures.model';
import { MeasuresService } from '@modules/admin/settings/inventory/measures/measures.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { CancelationService } from '@shared/services/cancelation.service';
import { Observable, map, startWith } from 'rxjs';

@Component({
    selector: 'app-measures-details',
    templateUrl: './measures-details.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinner,
        MatSelectModule,
        MatAutocompleteModule,
        MatTooltipModule,
        AsyncPipe,
        NgStyle,
        NgClass,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianValidationErrorPipe,
    ],
})
export class MeasuresDetailsComponent implements IDeactivateComponent {
    public formGroup!: FormGroup;
    public id?: number;
    public measure?: Measure;
    public measures = measuresData;
    public aspectRatios = aspectRatiosData;
    public filteredAspectRatios!: Observable<string[]>;

    public unitTypesSelector: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'units/types',
            params: {
                sort: { name: SortDirection.ASC },
                contains: { fields: ['name'] },
                paginate: false,
            },
        },
        dataSource: [],
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private activateRoute: ActivatedRoute,
        private measureService: MeasuresService,
        private invianMessages: InvianMessagesService,
        private invianConfirmation: InvianConfirmationService,
        private cancelationService: CancelationService
    ) {
        this.formInit();

        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.id = parseInt(params['id']);
                this.getMeasure();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            types_units_id: new FormControl<number | null>(null, Validators.required),
            unit: new FormControl<string | null>(null, Validators.required),
            width: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
            height: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
            area: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
            aspect_ratio: new FormControl<string | null>(null, [Validators.required, InvianValidators.isAspectRatio]),
        });

        this.filteredAspectRatios = this.formGroup.get('aspect_ratio')!.valueChanges.pipe(
            startWith(''),
            map((value) => this.filterAspectRatios(value ?? ''))
        );
    }

    private filterAspectRatios(value: string): string[] {
        const filterValue = value.toLowerCase();
        return this.aspectRatios.filter((item) => item.toLowerCase().includes(filterValue));
    }

    private getMeasure(): void {
        if (!this.id) return;

        this.formGroup.disable();

        this.measureService.get(this.id).subscribe({
            next: (response) => {
                this.setMeasure(response.data);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private setMeasure(measure: Measure): void {
        this.measure = measure;

        this.formGroup.setValue({
            types_units_id: measure.type_unit?.id,
            unit: measure.unit,
            width: measure.width,
            height: measure.height,
            aspect_ratio: measure.aspect_ratio,
            area: measure.area,
        });

        if (this.measure?.type_unit) {
            this.unitTypesSelector.dataSource = [this.measure.type_unit];
        }

        this.formGroup.enable();
    }

    private addMeasure(): void {
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.measureService.create(removeNulls(params)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.router.navigate(['/settings/inventory/measures']);
            },
            error: () => {
                this.formGroup.enable();
            },
        });
    }

    private updateMeasure(): void {
        if (!this.id) {
            return;
        }
        this.formGroup.disable();
        const params = this.formGroup.getRawValue();
        this.measureService.update(this.id, params).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.formGroup.markAsPristine();
                this.formGroup.enable();
                this.measure = response.data;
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

    public submit(): void {
        trimForm(this.formGroup);

        if (this.id) {
            this.updateMeasure();
        } else {
            this.addMeasure();
        }
    }

    public cancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.formGroup.dirty, '/settings/inventory/measures', () => {
                this.getMeasure();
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

    public get dimensions(): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        const containerWidth = 80;
        const containerHeight = 80;

        if (!this.formGroup.controls['width'].value || !this.formGroup.controls['height'].value) return dimension;

        const sourceWidth = this.formGroup.controls['width'].value;
        const sourceHeight = this.formGroup.controls['height'].value;

        if (sourceWidth > sourceHeight) {
            dimension.width = containerWidth;
            dimension.height = (sourceHeight * containerHeight) / sourceWidth;
        } else if (sourceWidth < sourceHeight) {
            dimension.width = (sourceWidth * containerWidth) / sourceHeight;
            dimension.height = containerHeight;
        } else {
            dimension.width = containerWidth;
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public get aspectRatioDimensions(): Dimension {
        const dimension: Dimension = { width: 0, height: 0 };
        const containerWidth = 80;
        const containerHeight = 80;

        if (!this.formGroup.controls['aspect_ratio'].value) return dimension;

        const aspectRatio = this.formGroup.controls['aspect_ratio'].value;

        const [sourceWidth, sourceHeight] = aspectRatio.split(':').map(Number);

        if (sourceWidth > sourceHeight) {
            dimension.width = containerWidth;
            dimension.height = (sourceHeight * containerHeight) / sourceWidth;
        } else if (sourceWidth < sourceHeight) {
            dimension.width = (sourceWidth * containerWidth) / sourceHeight;
            dimension.height = containerHeight;
        } else {
            dimension.width = containerWidth;
            dimension.height = containerHeight;
        }

        return dimension;
    }

    public get dimensionsUsage(): number {
        const dimension = this.dimensions;
        const aspectRatio = this.aspectRatioDimensions;

        const dimensionAspectRatio = dimension.width / dimension.height;
        const aspectRatioValue = aspectRatio.width / aspectRatio.height;

        const difference = Math.abs(dimensionAspectRatio - aspectRatioValue);

        return Math.round(100 - difference * 100);
    }

    public onCalculateArea(): void {
        // Get the width and height
        const width = this.formGroup.controls['width'].value;
        const height = this.formGroup.controls['height'].value;

        if (width <= 0 || height <= 0) {
            this.formGroup.controls['area'].setValue(0);
            return;
        }

        // Calculate the area
        const area = width * height;

        // Set the area value rounded to two decimal places
        this.formGroup.controls['area'].setValue(Math.round(area * 100) / 100);
    }

    public onCalculateAspectRatio(): void {
        // Get the width and height
        const width = this.formGroup.controls['width'].value;
        const height = this.formGroup.controls['height'].value;

        if (width <= 0 || height <= 0) {
            this.formGroup.controls['aspect_ratio'].setValue('1:1');
            return;
        }

        //  Get the greatest common divisor
        const gcd = (a: number, b: number): number => {
            return b === 0 ? a : gcd(b, a % b);
        };

        // Get the aspect ratio width and height
        const ratio = gcd(width, height);

        // Calculate the aspect ratio width and height
        const aspectRatioWidth = width / ratio;
        const aspectRatioHeight = height / ratio;

        // Get the common ratios
        const commonRatios = aspectRatiosData;

        // Get the closest ratio
        const closestRatio = commonRatios.reduce(
            (accumulator, currentValue) => {
                const [w, h] = currentValue.split(':').map(Number);
                const diff = Math.abs(w / h - aspectRatioWidth / aspectRatioHeight);

                // If the difference is less than the previous one, it returns the new ratio.
                return diff < accumulator.diff ? { ratio: currentValue, diff } : accumulator;
            },
            { ratio: '1:1', diff: Infinity } // Default ratio
        );

        this.formGroup.controls['aspect_ratio'].setValue(closestRatio.ratio);
    }
}
