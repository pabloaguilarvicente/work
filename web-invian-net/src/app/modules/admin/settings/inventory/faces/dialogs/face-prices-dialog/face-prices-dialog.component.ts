import { NgClass } from '@angular/common';
import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { weekdayAbbr } from '@invian/components/day-selector/day-select.model';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { Currencies } from '@invian/pipes/currencies/currencies.models';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { InvianValidators } from '@invian/validators/validators';
import { Hour, Schedule, ScheduleSegment } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { FaceSettingsService } from '@modules/admin/settings/inventory/faces/dialogs/face-prices-dialog/face-settings.service';
import { Face } from '@modules/admin/settings/inventory/faces/face.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { orderBy } from 'lodash-es';

@Component({
    selector: 'app-face-prices-dialog',
    templateUrl: './face-prices-dialog.component.html',
    imports: [
        NgClass,
        ReactiveFormsModule,
        FormsModule,
        MatTooltipModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        MatDialogModule,
        MatFormFieldModule,
        MatInputModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianValidationErrorPipe,
    ],
})
export class FacePricesDialogComponent implements OnInit {
    public loading = false;
    public formGroup!: FormGroup;
    public advertisersPerDayControl = new FormControl<number | null>(null, [
        Validators.required,
        InvianValidators.isInteger,
        Validators.min(1),
        InvianValidators.maxInteger(8),
    ]);
    public secondsLongestSegment = 0;
    public currencyCode = Currencies.getCurrency();
    public readonly weekdayAbbr = weekdayAbbr;
    public schedule: Schedule | null | undefined = null;
    public scheduleSegments: ScheduleSegment[] = [];

    public daysDictionary: Record<string, string> = {
        mo: 'monday',
        tu: 'tuesday',
        we: 'wednesday',
        th: 'thursday',
        fr: 'friday',
        sa: 'saturday',
        su: 'sunday',
    };

    /**
     * Constructor
     */
    constructor(
        private matDialogRef: MatDialogRef<FacePricesDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: Face,
        private invianMessages: InvianMessagesService,
        private faceSettingsService: FaceSettingsService,
        private schedulesService: SchedulesService,
        private unitsDevicesService: UnitsDevicesService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getFaceSettings();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            cost: new FormControl<number | null>(null, [
                Validators.required,
                Validators.min(0),
                InvianValidators.maxInteger(8),
                InvianValidators.maxDecimal(2),
            ]),
            price: new FormControl<number | null>(null, [
                Validators.required,
                Validators.min(0),
                InvianValidators.maxInteger(8),
                InvianValidators.maxDecimal(2),
            ]),
            impacts_per_day: new FormControl<number | null>(null, [
                Validators.required,
                InvianValidators.isInteger,
                Validators.min(1),
                InvianValidators.maxInteger(8),
            ]),
            guaranteed_reproductions: new FormControl<number | null>(null, [
                Validators.required,
                InvianValidators.isInteger,
                Validators.min(1),
                InvianValidators.maxInteger(8),
            ]),
            arts_minimum_duration: new FormControl<number | null>(null, [
                Validators.required,
                InvianValidators.isInteger,
                Validators.min(1),
                InvianValidators.maxInteger(8),
            ]),
        });

        if (this.data.type_element === 'static') {
            this.formGroup.controls['guaranteed_reproductions'].removeValidators(Validators.required);
            this.formGroup.controls['guaranteed_reproductions'].updateValueAndValidity();

            this.formGroup.controls['arts_minimum_duration'].removeValidators(Validators.required);
            this.formGroup.controls['arts_minimum_duration'].updateValueAndValidity();
        }
    }

    private getFaceSettings(): void {
        this.loading = true;
        this.formGroup.disable();
        this.advertisersPerDayControl.disable();

        this.faceSettingsService.getFaceSettings(this.data.id).subscribe({
            next: (response) => {
                this.formGroup.patchValue(response.data);

                this.loading = false;
                this.formGroup.enable();

                if (this.data.type_element !== 'static') {
                    this.getUnitDevice();
                }
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
                this.advertisersPerDayControl.enable();
            },
        });
    }

    private getUnitDevice(): void {
        const params = {
            fields: ['schedule.id', 'schedule.name'],
            unit: this.data.unit?.id,
        };
        this.unitsDevicesService.getAll(params).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.schedule = response.data[0].schedule as Schedule;
                    this.getSchedulesSegments();
                }
            },
        });
    }

    private getSchedulesSegments(): void {
        if (!this.schedule?.id) return;

        this.schedulesService.getSchedulesSegments(this.schedule.id).subscribe({
            next: (response) => {
                if (response.data.length > 0) {
                    this.scheduleSegments = orderBy(response.data, (item) =>
                        Object.values(this.daysDictionary).indexOf(item.day)
                    );

                    this.secondsLongestSegment = Math.max(
                        ...this.scheduleSegments.map((item) => this.getHoursSeconds(item.hours) ?? 0)
                    );

                    this.getAdvertisersEstimated();
                }
            },
        });
    }

    /**
     * Calculates the total number of seconds from an array of time ranges.
     */
    private getHoursSeconds(hours: Hour[]): number {
        return hours.reduce((acc, hour) => {
            const start = new Date(Dates.format(new Date(), DateFormat.DATE_01) + ' ' + hour.start);
            const end = new Date(Dates.format(new Date(), DateFormat.DATE_01) + ' ' + hour.end);
            const diff = end.getTime() - start.getTime();
            // TODO: One second is added to the calculation of seconds
            return acc + diff / 1000 + (Dates.isLastSecondOfDay(end) ? 1 : 0);
        }, 0);
    }

    private getAdvertisersEstimated(): void {
        const guaranteedReproductions = this.formGroup.controls['guaranteed_reproductions'].value ?? 0;
        const artsMinimumDuration = this.formGroup.controls['arts_minimum_duration'].value ?? 0;

        this.advertisersPerDayControl.enable();

        if (this.secondsLongestSegment === 0 || guaranteedReproductions === 0 || artsMinimumDuration === 0) {
            return;
        }

        const advertisersEstimated = Math.trunc(
            this.secondsLongestSegment / (guaranteedReproductions * artsMinimumDuration)
        );

        this.advertisersPerDayControl.setValue(advertisersEstimated);
    }

    private updateFaceSettings(): void {
        this.loading = true;
        this.formGroup.disable();
        this.advertisersPerDayControl.disable();

        this.faceSettingsService.updateFaceSettings(this.data.id, removeNulls(this.formGroup.value)).subscribe({
            next: (response) => {
                this.invianMessages.success(response.message);
                this.matDialogRef.close(true);
            },
            error: () => {
                this.loading = false;
                this.formGroup.enable();
                this.advertisersPerDayControl.enable();
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Getter for form controls
     */
    public get formControls() {
        return this.formGroup.controls;
    }

    /**
     * Close the dialog
     */
    public cancel(): void {
        this.matDialogRef.close();
    }

    /**
     * Save the form
     */
    public save(): void {
        if (this.formGroup.invalid || !this.formGroup.dirty || this.loading) {
            return;
        }

        this.updateFaceSettings();
    }

    public getSelectedDays(
        day: string,
        scheduleSegments: ScheduleSegment[],
        daysDictionary: Record<string, string>
    ): boolean {
        return scheduleSegments.some((segment) => segment.day === daysDictionary[day]);
    }

    public setGuaranteedReproductions(): void {
        const artsMinimumDuration = this.formGroup.controls['arts_minimum_duration'].value ?? 0;
        const advertisersEstimated = this.advertisersPerDayControl.value ?? 0;

        if (this.secondsLongestSegment === 0 || artsMinimumDuration === 0 || advertisersEstimated === 0) {
            return;
        }

        const guaranteedReproductions = Math.trunc(
            this.secondsLongestSegment / (artsMinimumDuration * advertisersEstimated)
        );

        this.formGroup.controls['guaranteed_reproductions'].setValue(guaranteedReproductions);
        this.formGroup.controls['guaranteed_reproductions'].markAsDirty();
    }

    public guaranteedReproductionsPerDay(): number {
        return Math.round(this.formControls['guaranteed_reproductions'].value);
    }

    public getImpactsPerDay(): number {
        const impactsPerHour = this.formGroup.controls['impacts_per_day'].value ?? 0;

        return Math.round((impactsPerHour / 3600) * this.secondsLongestSegment);
    }

    public getPercentageClientPerDay(): number {
        const artsMinimumDuration = this.formGroup.controls['arts_minimum_duration'].value ?? 0;
        const guaranteedReproductions = this.formGroup.controls['guaranteed_reproductions'].value ?? 0;

        return Number(
            (((guaranteedReproductions * artsMinimumDuration) / this.secondsLongestSegment) * 100).toFixed(2)
        );
    }
}
