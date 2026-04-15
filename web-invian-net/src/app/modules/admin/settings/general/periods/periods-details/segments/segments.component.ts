import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { Duration } from '@invian/pipes/duration/duration.model';
import { InvianMapToArrayPipe } from '@invian/pipes/mapToArray/map-to-array.pipe';
import { InvianValidationErrorPipe } from '@invian/pipes/validation-error/validation-error.pipe';
import { Period, Segment } from '@modules/admin/settings/general/periods/period.model';
import { PeriodsService } from '@modules/admin/settings/general/periods/periods.service';
import { TranslateModule } from '@ngx-translate/core';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { ResponseI } from '@shared/models/response.models';
import { addDays, addMonths, addWeeks, addYears, isAfter, isBefore, isSameDay, subDays } from 'date-fns';
import { Observable, of } from 'rxjs';

@Component({
    selector: 'periods-segments',
    templateUrl: './segments.component.html',
    imports: [
        MatButtonModule,
        MatProgressSpinnerModule,
        MatDatepickerModule,
        MatTooltipModule,
        MatFormFieldModule,
        MatInputModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianMapToArrayPipe,
        InvianValidationErrorPipe,
    ],
})
export class SegmentsComponent implements OnChanges, OnInit {
    private noEmitValueChangeEvents = false;

    @Input() mode: 'create' | 'update' = 'create';
    @Input() period?: Period;
    @Output() finish = new EventEmitter<Partial<Segment>[]>();
    @Output() goBack = new EventEmitter<void>();

    formGroupMap = new Map<number, FormGroup>();
    loading = false;
    minMax!: Record<'min' | 'max', Date>;
    segments = new Map<number, Partial<Segment>>();
    showGenerateNameButton = false;
    showGenerateSegmentsButton = false;
    timeInDays = new Map<number, string>();

    get formsValid(): boolean {
        for (const [, formGroup] of this.formGroupMap) {
            if (formGroup.invalid) return false;
        }

        return true;
    }

    constructor(private periodService: PeriodsService) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['period']?.currentValue && !changes['period']?.firstChange) {
            this.checkPeriodChanges(changes['period'].currentValue, changes['period'].previousValue).forEach(
                (change) => {
                    if (change === 'start_date' || change === 'finish_date' || change === 'type') {
                        this.showGenerateSegmentsButton = true;
                        this.minMax = {
                            min: new Date(this.period!.start_date + DateFormat.START_HOUR),
                            max: new Date(this.period!.finish_date + DateFormat.END_HOUR),
                        };
                    }
                    if (change === 'name') {
                        this.showGenerateNameButton = true;
                    }
                }
            );
        }
    }

    ngOnInit(): void {
        this.minMax = {
            min: new Date(this.period!.start_date + DateFormat.START_HOUR),
            max: new Date(this.period!.finish_date + DateFormat.END_HOUR),
        };
        if (this.mode === 'create') {
            this.generateSegments();
        } else if (this.mode === 'update') {
            this.getSegments();
        }
    }

    /**
     * Generate names for all segments. The names are generated based on the period name and the segment index.
     * @example
     * - Period name: 'Period 1'
     * - Segment 1: 'Period 1 #1'
     */
    public generateNames(): void {
        this.segments.forEach((segment, index) => {
            segment.name = this.period!.name + ' #' + index.toString();
            this.formGroupMap.get(segment.id!)?.patchValue({ name: segment.name });
        });
        this.showGenerateNameButton = false;
    }

    /**
     * Determinas wich is the function to add time to a date based on the period type.
     */
    public generateSegments(): void {
        if (!this.period) return;

        this.showGenerateSegmentsButton = false;
        let addTimeFn: (time: Date) => Date;
        switch (this.period.type.date_type) {
            case 'day':
                addTimeFn = (time) => {
                    return subDays(addDays(time, this.period!.type.quantity!), 1);
                };
                break;
            case 'week':
                addTimeFn = (time) => {
                    return subDays(addWeeks(time, this.period!.type.quantity!), 1);
                };
                break;
            case 'month':
                addTimeFn = (time) => {
                    return subDays(addMonths(time, this.period!.type.quantity!), 1);
                };
                break;
            case 'year':
                addTimeFn = (time) => {
                    return subDays(addYears(time, this.period!.type.quantity!), 1);
                };
                break;
        }

        const segments = this.createSegments(
            this.period.name,
            this.period.start_date,
            this.period.finish_date,
            addTimeFn
        );
        this.generateFormGroups(segments);
        this.segments = segments;
    }

    /**
     * Emit the goBack event if the mode is create, otherwise generate the form groups again.
     */
    public onGoBackOrCancel(): void {
        if (this.mode === 'create') {
            this.goBack.emit();
        }
        if (this.mode === 'update') {
            this.generateFormGroups(this.segments);
        }
    }

    /**
     * Emit the finish event if the mode is create, otherwise save the changes in the segments.
     */
    public onSaveOrFinish(): void {
        this.loading = true;
        if (this.mode === 'create') {
            this.formGroupMap.forEach((formGroup) => {
                formGroup.disable();
            });

            const segments = Array.from(this.formGroupMap.values()).map((formGroup, index) => {
                return {
                    index: index + 1,
                    name: formGroup.get('name')?.value,
                    start_date: Dates.format(formGroup.get('start_date')?.value, DateFormat.DATE_01),
                    finish_date: Dates.format(formGroup.get('finish_date')?.value, DateFormat.DATE_01),
                };
            });

            this.finish.emit(segments);
        }
        if (this.mode === 'update') {
            this.saveSegmentsChanges();
        }
    }

    /**
     * Check if the input form group has changes compared to the segment data.
     * @param segmentId : number - Segment id
     * @param formGroup : FormGroup - Form group with the segment data
     * @returns boolean : true if the form group has changes, false otherwise
     */
    private checkIfHasChanges(segmentId: number, formGroup: FormGroup): boolean {
        if (!formGroup.dirty) return false;

        const segment = this.segments.get(segmentId);

        if (!segment) return false;

        const formValues = formGroup.value;

        if (segment.name !== formValues.name) return true;

        const start = new Date(segment.start_date + DateFormat.START_HOUR);
        if (!isSameDay(start, formValues.start_date)) return true;

        const finish = new Date(segment.finish_date + DateFormat.END_HOUR);
        if (!isSameDay(finish, formValues.finish_date)) return true;

        return false;
    }

    /**
     * Calculate the changes between two period data.
     * @param newPeriod : Period - New period data
     * @param previousPeriod : Period - Previous period data
     * @returns string[] : Array with the fields that has changed in the period data
     */
    private checkPeriodChanges(newPeriod: Period, previousPeriod: Period): string[] {
        const changes: string[] = [];

        if (newPeriod.name !== previousPeriod.name) changes.push('name');
        if (newPeriod.start_date !== previousPeriod.start_date) changes.push('start_date');
        if (newPeriod.finish_date !== previousPeriod.finish_date) changes.push('finish_date');
        if (newPeriod.type.id !== previousPeriod.type.id) changes.push('type');

        return changes;
    }

    /**
     * Split the period in segments based on the period type.
     * @param prefix : string - Prefix for the segment name
     * @param start : string - Start date on the format 'YYYY-MM-DD'
     * @param finish : string - Finish date on the format 'YYYY-MM-DD'
     * @param addTimeFn : (time: Date) => Date - Function to add time to a date
     * @returns : Map<number, Partial<Segment>> - Map with the segments
     */
    private createSegments(
        prefix: string,
        start: string,
        finish: string,
        addTimeFn: (time: Date) => Date
    ): Map<number, Partial<Segment>> {
        const segments = new Map<number, Partial<Segment>>();

        let previousDate = new Date(start + DateFormat.START_HOUR);
        const finishDate = new Date(finish + DateFormat.END_HOUR);
        let index = 1;

        let computeDate = addTimeFn(previousDate);

        while (isBefore(computeDate, finishDate) && !isSameDay(computeDate, finishDate)) {
            segments.set(index, {
                id: index,
                name: this.segments.get(index)?.name ?? prefix + ' #' + index.toString(),
                start_date: Dates.format(previousDate, DateFormat.DATE_01),
                finish_date: Dates.format(computeDate, DateFormat.DATE_01),
            });

            previousDate = addDays(computeDate, 1);
            computeDate = addTimeFn(previousDate);
            index++;
        }

        segments.set(index, {
            id: index,
            name: this.segments.get(index)?.name ?? prefix + ' #' + index.toString(),
            start_date: Dates.format(previousDate, DateFormat.DATE_01),
            finish_date: Dates.format(finishDate, DateFormat.DATE_01),
        });

        return segments;
    }

    /**
     * Create a form group for each segment, subscribe it to the value changes and calculate the time in days.
     * @param segments : Map<number, Partial<Segment>> - Map with the segments
     */
    private generateFormGroups(segments: Map<number, Partial<Segment>>): void {
        for (const [key, value] of segments) {
            const formGroup = new FormGroup({
                name: new FormControl(value.name, [
                    Validators.required,
                    Validators.minLength(3),
                    Validators.maxLength(72),
                ]),
                start_date: new FormControl(new Date(value.start_date + DateFormat.START_HOUR)),
                finish_date: new FormControl(new Date(value.finish_date + DateFormat.START_HOUR)),
            });

            if (this.mode === 'update') {
                formGroup.disable();
            } else if (this.mode === 'create') {
                formGroup.valueChanges.subscribe((value) => {
                    if (value.start_date && value.finish_date) {
                        this.timeInDays.set(
                            key,
                            Duration.convertRangeToReadableTime(value.start_date, value.finish_date, 1)
                        );
                    }
                });

                formGroup.controls['name'].valueChanges.subscribe(() => {
                    if (this.noEmitValueChangeEvents) return;
                    this.showGenerateNameButton = true;
                });

                formGroup.controls['start_date'].valueChanges.subscribe((startDate) => {
                    if (this.noEmitValueChangeEvents) return;
                    this.showGenerateSegmentsButton = true;

                    if (!startDate) return;
                    this.repairDateColissions(value.id!, 'start', startDate);
                });

                formGroup.controls['finish_date'].valueChanges.subscribe((finishDate) => {
                    if (this.noEmitValueChangeEvents) return;
                    this.showGenerateSegmentsButton = true;

                    if (!finishDate) return;
                    this.repairDateColissions(value.id!, 'finish', finishDate);
                });
            }

            this.formGroupMap.set(key, formGroup);

            this.timeInDays.set(key, Duration.convertRangeToReadableTime(value.start_date!, value.finish_date!, 1));
        }
    }

    /**
     * Get the segments for the period from the service.
     */
    private getSegments(): void {
        if (!this.period) return;
        this.periodService
            .getPeriodSegments(this.period.id, {
                fields: ['id', 'name', 'start_date', 'finish_date'],
            })
            .subscribe((response) => {
                const segments = new Map<number, Partial<Segment>>(
                    response.data.map((segment) => {
                        return [segment.id, segment];
                    })
                );

                this.generateFormGroups(segments);
                this.segments = segments;
            });
    }

    /**
     * Delete segments that were occupied by the change and move the dates of the segments that were affected.
     * @param id : number - Segment id
     * @param change : 'start' | 'finish' - Whether the change was made on the start or finish date form control
     * @param newDate : Date - New date - Date object with the new date
     */
    private repairDateColissions(id: number, change: 'start' | 'finish', newDate: Date): void {
        const segmentIds = Array.from(this.formGroupMap.keys());
        const keyIndex = segmentIds.findIndex((key) => key === id);

        this.noEmitValueChangeEvents = true;
        if (change === 'start') {
            for (let i = keyIndex - 1; i >= 0; i--) {
                const formGroupToCheck = this.formGroupMap.get(segmentIds[i]);
                if (!formGroupToCheck) continue;

                // Dates on the form have 00:00:00 as time
                const start_date: Date = formGroupToCheck.get('start_date')!.value;
                const finish_date: Date = formGroupToCheck.get('finish_date')!.value;

                if (!isBefore(start_date, newDate)) {
                    this.segments.delete(id);
                    this.formGroupMap.delete(id);
                    continue;
                }

                if (!isBefore(finish_date, newDate)) {
                    formGroupToCheck.patchValue({ finish_date: subDays(newDate, 1) });
                    continue;
                }

                break;
            }
        }

        if (change === 'finish') {
            for (let i = keyIndex + 1; i < segmentIds.length; i++) {
                const formGroupToCheck = this.formGroupMap.get(segmentIds[i]);
                if (!formGroupToCheck) continue;

                // Dates on the form have 00:00:00 as time
                const start_date: Date = formGroupToCheck.get('start_date')!.value;
                const finish_date: Date = formGroupToCheck.get('finish_date')!.value;

                if (!isAfter(finish_date, newDate)) {
                    this.formGroupMap.delete(id);
                    this.segments.delete(id);
                    continue;
                }

                if (!isAfter(start_date, newDate)) {
                    formGroupToCheck.patchValue({ start_date: addDays(newDate, 1) });
                    continue;
                }

                break;
            }
        }

        this.noEmitValueChangeEvents = false;
    }

    /**
     * Save changes in segments. The changes are saved in sequence.
     * Only used in update mode.
     */
    private saveSegmentsChanges(): void {
        const changes$: Observable<ResponseI<Segment> | null>[] = [];

        for (const [key, formGroup] of this.formGroupMap) {
            if (!this.checkIfHasChanges(key, formGroup as FormGroup)) continue;
            changes$.push(this.updateSegment(key, formGroup as FormGroup));
        }

        sendObservablesInSequence(changes$).subscribe(() => {
            this.getSegments();
        });
    }

    /**
     * Calls the service to update a segment.
     * @param segmentId : number - Segment id
     * @param formGroup : FormGroup - Form group with the segment data
     * @returns
     */
    private updateSegment(segmentId: number, formGroup: FormGroup): Observable<ResponseI<Segment> | null> {
        if (formGroup.invalid) return of(null);

        return this.periodService.updatePeriodSegment(this.period!.id, segmentId, {
            name: formGroup.get('name')?.value,
            start_date: Dates.format(formGroup.get('start_date')?.value, DateFormat.DATE_01),
            finish_date: Dates.format(formGroup.get('finish_date')?.value, DateFormat.DATE_01),
        });
    }
}
