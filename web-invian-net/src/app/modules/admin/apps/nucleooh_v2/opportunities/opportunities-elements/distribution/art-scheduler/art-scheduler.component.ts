/* eslint-disable @typescript-eslint/no-explicit-any */
import {
    Component,
    computed,
    effect,
    EventEmitter,
    input,
    OnChanges,
    OnDestroy,
    OnInit,
    Output,
    Signal,
    SimpleChanges,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatRippleModule } from '@angular/material/core';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { FaceAvailability } from '@invian/components/availability/availability-progress/availability.model';
import {
    getDatesFromWeekDay,
    getDatesFromWeekdays,
    getDatesLengthPerWeekDay,
    getDatesLengthPerWeekdayInDateList,
    getWeekDayFromDate,
    getWeekDays,
    getWeekdaysInRange,
    stringToWeekDayAbbr,
    Weekdays,
    weekdayToDayweek,
} from '@invian/components/day-selector/day-select.model';
import { InvianDaySelectorComponent } from '@invian/components/day-selector/day-selector.component';
import {
    InvianProgrammaticCalendarComponent,
    ProgrammaticCalendarEvent,
} from '@invian/components/programmatic-calendar/programmatic-calendar.component';
import {
    ProgrammaticTimesDialogComponent,
    ProgrammaticTimesDialogData,
    ProgrammaticTimesDialogResult,
} from '@invian/components/programmatic-times/dialog/dialog.component';
import { ProgrammaticTimeSegmentData } from '@invian/components/programmatic-times/programmatic-times.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { parseSchedule } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.helper';
import {
    flattenDatesAndDays,
    OpportunityArtSchedule,
    OpportunityArtSchedulerPayload,
    UnitExclution,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import { ArtSchedulerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/services/art-scheduler-facade.service';
import { ArtSchedulerChangesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/store/art-scheduler-changes.service';
import { ArtSchedulerStore } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/store/art-scheduler-store.service';
import { CustomReproductionsChangesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions-changes.service';
import { CustomReproductionsFacadeService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions-facade.service';
import {
    OpportunityCustomReproduction,
    OpportunityCustomReproductionPayload,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions.model';
import {
    OpportunityFaceArtDates,
    OpportunityFacesWithArts,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import {
    getAdjustedSaleValues,
    getHoursPerDateInCustomSchedules,
    getHoursPerDateInSchedules,
    mapDaysAndDates,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.helper';
import {
    ArtSchedule,
    eachDayInInterval,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { SalesDistributionService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution.service';
import { ArtSetup } from '@modules/admin/cms/campaigns/campaigns.models';
import { Hour, ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { TranslateModule } from '@ngx-translate/core';
import { cloneFormGroup } from '@shared/functions/form-utils';
import { subDays } from 'date-fns';
import { cloneDeep, debounce, difference, groupBy, isNil, isNull, keyBy, partition, uniq } from 'lodash-es';
import { combineLatest, Observable, Subject, take, takeUntil } from 'rxjs';

export interface ArtSchedulerData {
    distribution: OpportunityFacesWithArts;
    art: OpportunityFaceArtDates;
    opportunity: Opportunity;
}

export interface ArtSchedulerEvent {
    opportunity_face_id: number;
    observables: Observable<any>[];
}

/**
 * ArtSchedulerChanges
 * update: Record<string, ArtSchedulerCreate> - Key is schedule id, value is the updated schedule
 * new: ArtSchedulerCreate[] - New schedules
 * delete: number[] - Schedules id to delete
 */
export interface ArtSchedulerChanges {
    update: Record<string, OpportunityArtSchedulerPayload>;
    new: OpportunityArtSchedulerPayload[];
    delete: number[];
}

@Component({
    selector: 'invian-art-scheduler',
    templateUrl: './art-scheduler.component.html',
    imports: [
        MatButtonModule,
        MatTooltipModule,
        MatIconModule,
        MatMenuModule,
        MatRippleModule,
        ReactiveFormsModule,
        TranslateModule,
        InvianDaySelectorComponent,
        InvianProgrammaticCalendarComponent,
    ],
})
export class ArtSchedulerComponent implements OnInit, OnDestroy, OnChanges {
    public readonly minDate = input<string>('');
    public readonly maxDate = input<string>('');
    public readonly distribution = input.required<OpportunityFacesWithArts>();
    public readonly availability = input.required<FaceAvailability[]>();
    public readonly type = input<ArtSetup.DAYS | ArtSetup.DATES | ArtSetup.DAYS_TIMES | ArtSetup.DATES_TIMES>(
        ArtSetup.DATES
    );
    public readonly disabled = input<boolean>(false);

    private globalType: Signal<ArtSetup.DATES | ArtSetup.DAYS> = computed(() => {
        if (this.type() === ArtSetup.DATES_TIMES) return ArtSetup.DATES;
        if (this.type() === ArtSetup.DAYS_TIMES) return ArtSetup.DAYS;
        if (this.type() === ArtSetup.DATES) return ArtSetup.DATES;
        if (this.type() === ArtSetup.DAYS) return ArtSetup.DAYS;

        return ArtSetup.DAYS;
    });

    public isTimes = computed(() => this.type() === ArtSetup.DATES_TIMES || this.type() === ArtSetup.DAYS_TIMES);

    protected isMenuOpen = false;

    public excludeDates = computed(() => {
        const yesterday = subDays(new Date(), 1);
        const excludeDates = eachDayInInterval({
            start: this.minDateInput(),
            end: yesterday,
        });

        const includeDates = eachDayInInterval({
            start: new Date(),
            end: this.maxDateInput(),
        });

        const keyed = keyBy(this.availability(), 'date');

        includeDates.forEach((day) => {
            const avail = keyed[Dates.format(day, DateFormat.DATE_01)];
            if (isNil(avail)) return;
            let totalThisDay = avail.available_seconds;
            (this.distribution().arts ?? []).forEach((art) => {
                const custom = this.customReproductions.getCustomReproductions(
                    art.id,
                    Dates.format(day, DateFormat.DATE_01)
                );
                const seconds = (custom?.sale_value ?? art.sale_value) * (art.duration ?? art.art_temporary.duration);

                totalThisDay += seconds;
            });
            if (totalThisDay <= 0) {
                excludeDates.push(day);
            }
        });
        return excludeDates;
    });

    /**
     * Form group
     * key: string - Id of the face art or sd_face_id|sd_art_id
     * value: FormControl - Array of days
     */
    public formGroup: FormGroup;

    public exclude?: UnitExclution;
    public unitScheduleDays: Weekdays[] = [];

    public loading = true;

    public maxDateInput = computed(() => {
        return new Date(this.maxDate() + DateFormat.START_HOUR);
    });

    public minDateInput = computed(() => {
        return new Date(this.minDate() + DateFormat.START_HOUR);
    });

    public currentTrigger?: MatMenuTrigger;

    @Output() public hasChanges = new EventEmitter<boolean>();

    public showWarning = false;

    /**
     * Selected per week days
     * key: string - Id of the sd_face_id|sd_art_id
     * value: 'total' | 'partial' | 'none'
     *        total: All days of that weekday are selected
     *        partial: Some days of that weekday are selected
     *        none: No days of that weekday are selected
     */
    public faceArtWithselectedPerWeekDays: Record<
        string,
        Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'> | null
    > = {};

    public allDays = getWeekDays();

    public openMenuDebounce = debounce(
        (param) => {
            this.openMenu(param);
        },
        250,
        {
            leading: false,
            trailing: true,
        }
    );

    protected restoreScroll: Subject<void> = new Subject<void>();

    private onDestroy: Subject<void> = new Subject<void>();

    public formGroupKeyName = computed(() => {
        return this.distribution().arts?.map((art) => {
            return {
                key: this.createKey(art),
                name: art.art_temporary.name,
                isLocal: isNil(art.id),
            };
        });
    });

    protected excludeDays: Weekdays[] = [];

    /**
     * Constructor
     */
    constructor(
        private artSchedulerStore: ArtSchedulerStore,
        private matDialog: MatDialog,
        private customReproductions: CustomReproductionsFacadeService,
        private artSchedulerChanges: ArtSchedulerChangesService,
        private customReproductionsChanges: CustomReproductionsChangesService,
        private salesDistributionService: SalesDistributionService,

        private artSchedulerService: ArtSchedulerService
    ) {
        this.formGroup = new FormGroup({});

        effect(() => {
            this.artSchedulerStore.unitSchedules.pipe(take(1)).subscribe((unitSchedules) => {
                if (!unitSchedules) return;
                this.handleSchedules(unitSchedules);
            });
        });
    }

    ngOnInit(): void {
        this.start();
        this.artSchedulerService.finishLoading$.pipe(takeUntil(this.onDestroy)).subscribe(() => {
            this.start();
        });
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['type'] && !changes['type'].firstChange) {
            this.formGroup = new FormGroup({});
            this.start();
        }
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    private start(): void {
        this.artSchedulerStore.unitExclude.pipe(take(1)).subscribe((unitExclude) => {
            if (!unitExclude) return;
            this.exclude = unitExclude.get(this.distribution()!.unit!.id);
        });

        this.artSchedulerStore.unitSchedules.pipe(take(1)).subscribe((unitSchedules) => {
            if (!unitSchedules) return;
            this.handleSchedules(unitSchedules);
        });
    }

    public openDialog(fadKey: string): void {
        combineLatest([this.artSchedulerStore.unitSchedules])
            .pipe(take(1))
            .subscribe(([unitSchedules]) => {
                if (isNull(unitSchedules)) return;
                const sdArt = this.distribution()!.arts?.find((art) => this.createKey(art) === fadKey);

                if (!sdArt) {
                    this.loading = false;
                    return;
                }

                const currentInner = this.artSchedulerChanges
                    .current()
                    .getInner(this.distribution()!.id, sdArt.date.id);

                const segmentData = this.getSegmentData(currentInner ?? [], sdArt);
                const unitSchedule = unitSchedules.get(this.distribution()!.unit!.id)!;
                this.matDialog
                    .open(ProgrammaticTimesDialogComponent, {
                        data: {
                            subtitle: `${this.distribution()!.unit.name} | ${this.distribution()!.face.type.name} | ${this.distribution()!.city.name}`,
                            dayConfig: unitSchedule,
                            segmentData,
                            range: {
                                start: this.minDate(),
                                end: this.maxDate(),
                            },
                            disabled: this.disabled(),
                        } as ProgrammaticTimesDialogData,
                        width: '100%',
                        maxWidth: '900px',
                        height: 'auto',
                        maxHeight: '90vh',
                        autoFocus: false,
                        closeOnNavigation: true,
                    })
                    .afterClosed()
                    .subscribe((result: ProgrammaticTimesDialogResult) => {
                        if (!result || !result.data) return;
                        const currentInnerParsed = parseSchedule(result.data, unitSchedule, this.globalType(), {
                            start: this.minDateInput(),
                            end: this.maxDateInput(),
                        })?.map((schedule) => ({
                            ...schedule,
                            times: schedule.times && schedule.times.length > 0 ? schedule.times : undefined,
                            face_art: sdArt,
                            id: undefined,
                        }));

                        this.artSchedulerChanges.addChanges(this.distribution()!.id, sdArt.date.id, currentInnerParsed);

                        if (result.spread) {
                            this.handleSpread(sdArt);
                            this.updateFormControlsAfterSpread(sdArt, result.data);
                        }

                        this.fillSelectedPerWeekDays();
                        this.handleTimesChanges(result.data, unitSchedule);
                    });
            });
    }

    private updateScheduleChange(
        value: Partial<OpportunityArtSchedule>[],
        sdArtDateId: number,
        unitSchedule?: ScheduleDay[]
    ): void {
        if (!unitSchedule) {
            combineLatest([this.artSchedulerStore.unitSchedules])
                .pipe(take(1))
                .subscribe(([unitSchedules]) => {
                    if (isNull(unitSchedules)) return;
                    const unitSchedule = unitSchedules.get(this.distribution()!.unit!.id)!;

                    this.artSchedulerChanges.updateScheduleChange(
                        {
                            key: this.distribution()!.id,
                            innerKey: sdArtDateId,
                            value: value,
                        },
                        {
                            start: this.minDateInput(),
                            end: this.maxDateInput(),
                        },
                        this.globalType(),
                        unitSchedule
                    );
                });
            return;
        }

        this.artSchedulerChanges.updateScheduleChange(
            {
                key: this.distribution()!.id,
                innerKey: sdArtDateId,
                value: value,
            },
            {
                start: this.minDateInput(),
                end: this.maxDateInput(),
            },
            this.globalType(),
            unitSchedule
        );
    }

    private updateFormControlsAfterSpread(
        spreadedArt: OpportunityFaceArtDates,
        data: Pick<ArtSchedule, 'id' | 'days' | 'times'>[]
    ): void {
        if (this.globalType() === ArtSetup.DAYS) {
            const days = uniq(data.reduce((acc, cur) => acc.concat(cur.days as Weekdays[]), [] as Weekdays[]));
            this.distribution()!.arts?.forEach((art) => {
                if (spreadedArt.date.id === art.date.id) return;
                const key = this.createKey(art);
                this.formGroup.controls[key].setValue(days);
            });
        } else {
            const customSchedules: Map<number, Partial<OpportunityArtSchedule>[] | undefined> =
                this.artSchedulerChanges.current().get(this.distribution()!.id) ?? new Map();

            this.distribution()!.arts?.forEach((art) => {
                if (spreadedArt.date.id === art.date.id) return;
                const key = this.createKey(art);
                if (!customSchedules.get(art.date.id)) return;
                const dates = customSchedules
                    .get(art.date.id)!
                    .map((schedule) => schedule.dates)
                    .flat()
                    .filter((d) => d !== undefined);
                this.formGroup.controls[key].setValue(dates);
            });
        }
    }

    private handleSpread(sdArt: OpportunityFaceArtDates): void {
        const currentInnerTemplate = this.artSchedulerChanges
            .current()
            .getInner(this.distribution()!.id, sdArt.date.id);
        if (!currentInnerTemplate) return;

        this.distribution().arts?.forEach((art) => {
            const currentInner = currentInnerTemplate.map((schedule) => ({
                ...schedule,
                face_art: art,
            }));
            this.artSchedulerChanges.addChanges(this.distribution()!.id, art.date.id, currentInner);
        });
    }

    private updateVisualization(change: Partial<OpportunityArtSchedule>[], cfad: OpportunityFaceArtDates): void {
        const days = change.reduce((acc, cur) => acc.concat(cur.days as Weekdays[]), [] as Weekdays[]);

        const key = this.createKey(cfad) as string;
        if (this.globalType() === ArtSetup.DAYS) {
            this.formGroup.get(key)?.setValue(days);
        } else if (this.globalType() === ArtSetup.DATES) {
            this.fillSelectedPerWeekDays();
            const current = this.formGroup.get(key)?.value as string[];
            const newCurrent = current.filter((d) => {
                const weekDayForThisDate = getWeekDayFromDate(new Date(d + DateFormat.START_HOUR));
                return days.includes(weekDayForThisDate);
            });
            this.formGroup.get(key)?.setValue(newCurrent);
        }
    }

    /**
     * Manage the change of custom reproductions in case of adding or removing hours from the schedules
     * @param result : Pick<OpportunityArtSchedule, 'id' | 'days' | 'times'>
     * @param scheduleDay : ScheduleDay[]
     */
    private handleTimesChanges(
        result: Pick<OpportunityArtSchedule, 'id' | 'days' | 'times'>[],
        scheduleDay: ScheduleDay[]
    ): void {
        const grouped = groupBy(result, 'id');

        const dpwd = getDatesFromWeekdays(this.minDateInput(), this.maxDateInput());

        Object.values(grouped).forEach((change) => {
            const cfad = (this.distribution().arts ?? []).find((art) => art.art_temporary.id === change[0].id);
            if (!cfad) return;
            this.updateVisualization(change, cfad);
            const hoursPerDate = getHoursPerDateInSchedules(scheduleDay, dpwd);
            const values = this.adjustHourChanges(hoursPerDate, change, dpwd);

            const obj = values.reduce(
                (acc, cur) => {
                    acc[cur.date_at] = cur;
                    return acc;
                },
                {} as Record<string, OpportunityCustomReproduction>
            );

            const current = this.customReproductionsChanges.getInner(this.distribution()!.id, cfad.date.id);
            const union = { ...current, ...obj };
            this.customReproductionsChanges.addChanges(this.distribution()!.id, cfad.date.id, union);

            this.customReproductionsChanges.addChanges(this.distribution()!.id, cfad.date.id, obj);
        });
    }

    private adjustHourChanges(
        currentHours: Map<string, number>,
        change: Pick<OpportunityArtSchedule, 'id' | 'days' | 'times'>[],
        dpwd: Record<Weekdays, Date[]>
    ): OpportunityCustomReproductionPayload[] {
        const newHoursPerDates = getHoursPerDateInCustomSchedules(change, dpwd);
        const cfad = (this.distribution().arts ?? []).find((art) => art.art_temporary.id === change[0].id);

        if (!cfad) return [];

        const reproductions = this.salesDistributionService.getArtValueInReproductions(
            this.distribution()!.id,
            cfad.date.id
        );
        const payload = getAdjustedSaleValues<OpportunityCustomReproductionPayload>(
            currentHours,
            newHoursPerDates,
            cfad,
            this.availability(),
            'opportunities',
            reproductions
        );

        // Remove the reproductions that has the same value as the one save or to be saved, and
        // remove the values than are 0 or lower.
        // 0 values means a date removal and it should be handle by the art scheduler changes services
        return payload.filter((item) => item.sale_value !== reproductions && item.sale_value > 0);
    }

    private createKey(ofad: OpportunityFaceArtDates): string {
        return this.distribution().id + '|' + ofad.date.id;
    }

    private getSegmentData(
        custom: Partial<OpportunityArtSchedule>[],
        fad: OpportunityFaceArtDates
    ): ProgrammaticTimeSegmentData[] {
        const ptsd: ProgrammaticTimeSegmentData[] = [];

        const scheduleDays = this.artSchedule2ScheduleDay(custom);
        ptsd.push({
            id: fad.art_temporary.id,
            name: fad.art_temporary.name,
            scheduleDays: scheduleDays.length > 0 ? scheduleDays : undefined,
        });
        return ptsd;
    }

    private artSchedule2ScheduleDay(
        artSchedule: Partial<OpportunityArtSchedule>[]
    ): Pick<ScheduleDay, 'day' | 'hours'>[] {
        const scheduleDays: Pick<ScheduleDay, 'day' | 'hours'>[] = [];
        if (artSchedule.length === 0) return scheduleDays;
        artSchedule.forEach((schedule) => {
            let weekdays: Weekdays[] = [];
            let hours: Hour[] = [];
            if (schedule.dates && schedule.dates.length > 0) {
                const wd = getDatesLengthPerWeekdayInDateList(
                    schedule.dates.map((date) => new Date(date + DateFormat.START_HOUR))
                );

                Object.entries(wd).forEach(([key, value]) => {
                    if (value === 0) return;
                    weekdays.push(key as Weekdays);
                });
            }

            if (schedule.days && schedule.days.length > 0) {
                weekdays = schedule.days
                    .map((day) => stringToWeekDayAbbr(day))
                    .filter((day) => !isNull(day)) as Weekdays[];
            }

            if (schedule.times && schedule.times.length > 0) {
                hours = schedule.times
                    .map((time) => {
                        return {
                            start: time.start,
                            end: time.end,
                        };
                    })
                    .filter((time) => !isNull(time));
            } else {
                hours = [
                    {
                        start: '00:00:00',
                        end: '23:59:59',
                    },
                ];
            }

            weekdays.forEach((weekday) => {
                scheduleDays.push({
                    day: weekdayToDayweek(weekday),
                    hours: hours,
                });
            });
        });

        return scheduleDays;
    }

    /**
     * Handle save changes. After modifying the days selector or the dates selector, this function
     * will modify the customSchedules property, and will compute the necessarys requests that has
     * to be send to the server once the user clicks the save button
     * @param fgKey : number - Computed key
     */
    private onSaveChanges(fgKey: string): void {
        this.loading = true;

        const formGroup = cloneDeep(this.formGroup);

        const sdArt = this.distribution()!.arts?.find((art) => this.createKey(art) === fgKey);
        if (!sdArt) {
            this.loading = false;
            return;
        }
        const body: any = {};

        if (formGroup.controls[fgKey + ''] && formGroup.controls[fgKey + ''].dirty) {
            if (this.globalType() === ArtSetup.DAYS) {
                body['days'] = uniq(formGroup.controls[fgKey + ''].value.map((day: Weekdays) => weekdayToDayweek(day)));
            }
            if (this.globalType() === ArtSetup.DATES) {
                body['dates'] = uniq(formGroup.controls[fgKey + ''].value);
            }
        }

        if (!body['days'] && !body['dates']) {
            this.loading = false;
            return;
        }

        this.updateScheduleChange(
            [
                {
                    dates: body['dates'],
                    days: body['days'],
                    face_art: sdArt,
                },
            ],
            sdArt.date.id
        );

        if (!sdArt.id) {
            this.loading = false;
            return;
        }

        this.loading = false;
    }

    private handleSchedules(unitSchedules: Map<number, ScheduleDay[]> | null, sd_arts_ids_modified?: number[]): void {
        if (!this.exclude || !unitSchedules?.get(this.distribution()!.unit!.id)) {
            this.loading = true;
            return;
        }

        if (this.distribution()!.arts?.length === 0) {
            this.loading = false;
            return;
        }

        const formGroup = cloneFormGroup(this.formGroup);
        const currentChanges = this.artSchedulerChanges.current();

        const [withSchedule, withoutSchedule] = partition(this.distribution()!.arts, (art) => {
            return (
                art.with_schedule ||
                (sd_arts_ids_modified && sd_arts_ids_modified.includes(art.art_temporary.id)) ||
                currentChanges?.has(this.distribution().id, art.date.id)
            );
        });

        // Custom schedules has not loaded yet
        if (withSchedule.some((art) => !currentChanges.has(this.distribution().id, art.date.id))) {
            return;
        }

        const weekDays = getWeekdaysInRange(this.minDateInput(), this.maxDateInput());

        const includedDays = difference(weekDays, this.exclude!.days!);

        this.excludeDays = difference(getWeekDays(), includedDays);

        const control = this.createControl(includedDays);
        const schedule = unitSchedules?.get(this.distribution()!.unit.id) ?? [];

        withoutSchedule.forEach((art) => {
            const key = this.createKey(art);
            formGroup.setControl(key, cloneDeep(control));

            if (!schedule) return;
        });

        withSchedule.forEach((art) => {
            let customSchedule: Partial<OpportunityArtSchedule>[] = [];
            if (currentChanges.has(this.distribution().id, art.date.id)) {
                customSchedule = currentChanges.getInner(this.distribution().id, art.date.id)!;
            }

            if (!customSchedule || customSchedule.length === 0) return;

            const key = this.createKey(art);
            formGroup.setControl(key, this.createCustomControl(customSchedule));
        });

        this.formGroup = formGroup;

        this.loading = false;
        this.fillSelectedPerWeekDays();
    }

    public onDayChange(event: Weekdays[], fgKey: string): void {
        this.formGroup.controls[fgKey + ''].setValue(event, {
            emitEvent: false,
        });
        this.formGroup.controls[fgKey + ''].markAsDirty();

        this.onSaveChanges(fgKey);
        this.hasChanges.emit(this.formGroup.dirty);
    }

    public onProgrammaticCalendarChange(event: ProgrammaticCalendarEvent, opportunityFaceArtDateId: string): void {
        this.formGroup.controls[opportunityFaceArtDateId + ''].setValue(
            event.value.map((day: Date) => Dates.format(day, DateFormat.DATE_01))
        );
        this.formGroup.controls[opportunityFaceArtDateId + ''].markAsDirty();
        this.hasChanges.emit(this.formGroup.dirty);

        this.onSaveChanges(opportunityFaceArtDateId);

        if (!this.faceArtWithselectedPerWeekDays) return;
        this.faceArtWithselectedPerWeekDays[opportunityFaceArtDateId] = event.selectedDatesLengthPerWeekday;
    }

    /**
     * Creates a form control with the value depending on the type. Its only used when value is NOT custom
     * @param weekdays : (Weekdays | null)[] - Array of weekdays saved
     * @returns FormControl
     */
    private createControl(weekdays: (Weekdays | null)[]): FormControl {
        if (this.globalType() === ArtSetup.DAYS) {
            return new FormControl(
                {
                    value: weekdays,
                    disabled: false,
                },
                [Validators.required]
            );
        } else if (this.globalType() === ArtSetup.DATES) {
            const dates = weekdays
                .map((day) => {
                    if (day === null) return null;
                    return getDatesFromWeekDay(day, this.minDateInput(), this.maxDateInput());
                })
                .filter((date) => date !== null)
                .flatMap((date) => date)
                .map((date) => Dates.format(date, DateFormat.DATE_01));

            return new FormControl(
                {
                    value: dates,
                    disabled: false,
                },
                [Validators.required]
            );
        }

        return new FormControl();
    }

    private fillSelectedPerWeekDays(): void {
        if (this.globalType() === ArtSetup.DAYS) {
            return;
        }

        const artDateWithselectedPerWeekDays: Record<
            string,
            Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'>
        > = {};
        const customSchedules: Map<number, Partial<OpportunityArtSchedule>[] | undefined> =
            this.artSchedulerChanges.current().get(this.distribution()!.id) ?? new Map();

        const dateLengthPerWeekDay = getDatesLengthPerWeekDay(this.minDateInput(), this.maxDateInput());
        this.distribution()!.arts?.forEach((art) => {
            const useKey = this.createKey(art);
            const customSchedule = customSchedules?.get(art.date.id);
            if (customSchedule) {
                const dates = this.getDatesFromCustomSchedule(customSchedule);
                const comparison = this.compareWithDefaultSchedule(dates, dateLengthPerWeekDay);
                artDateWithselectedPerWeekDays[useKey] = comparison;
            } else {
                artDateWithselectedPerWeekDays[useKey] = new Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'>([
                    [Weekdays.SUN, dateLengthPerWeekDay[Weekdays.SUN] === 0 ? 'disabled' : 'total'],
                    [Weekdays.MON, dateLengthPerWeekDay[Weekdays.MON] === 0 ? 'disabled' : 'total'],
                    [Weekdays.TUE, dateLengthPerWeekDay[Weekdays.TUE] === 0 ? 'disabled' : 'total'],
                    [Weekdays.WED, dateLengthPerWeekDay[Weekdays.WED] === 0 ? 'disabled' : 'total'],
                    [Weekdays.THU, dateLengthPerWeekDay[Weekdays.THU] === 0 ? 'disabled' : 'total'],
                    [Weekdays.FRI, dateLengthPerWeekDay[Weekdays.FRI] === 0 ? 'disabled' : 'total'],
                    [Weekdays.SAT, dateLengthPerWeekDay[Weekdays.SAT] === 0 ? 'disabled' : 'total'],
                ]);
            }
        });
        this.faceArtWithselectedPerWeekDays = artDateWithselectedPerWeekDays;
    }

    private getDatesFromCustomSchedule(artSchedule: Partial<OpportunityArtSchedule>[]): string[] {
        const { days, dates } = flattenDatesAndDays(artSchedule);
        const mapped = mapDaysAndDates(
            days,
            dates,
            {
                start: this.minDateInput(),
                end: this.maxDateInput(),
            },
            'dates'
        ) as string[];
        return mapped;
    }

    private compareWithDefaultSchedule(
        dates: string[],
        defaultDates: Record<Weekdays, number>
    ): Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'> {
        const counter = getDatesLengthPerWeekdayInDateList(dates.map((date) => new Date(date + DateFormat.START_HOUR)));

        const selectedPerWeekDays: Map<Weekdays, 'total' | 'partial' | 'none' | 'disabled'> = new Map<
            Weekdays,
            'total' | 'partial' | 'none' | 'disabled'
        >(
            Object.entries(defaultDates).map(([key, value]) => {
                let type: 'total' | 'partial' | 'none' | 'disabled' = 'disabled';

                if (value === 0) return [key as Weekdays, 'disabled'];

                if (counter[key as Weekdays] === value) {
                    type = 'total';
                }

                if (counter[key as Weekdays] > 0 && counter[key as Weekdays] < value) {
                    type = 'partial';
                }

                if (counter[key as Weekdays] === 0) {
                    type = 'none';
                }

                return [key as Weekdays, type];
            })
        );

        return selectedPerWeekDays;
    }

    /**
     * Creates a form control with the value depending on the type. Its only used when value is custom
     * @param weekdays : (Weekdays | null)[] - Array of weekdays saved
     * @returns FormControl
     */
    private createCustomControl(artSchedule: Partial<OpportunityArtSchedule>[]): any {
        const { days, dates } = flattenDatesAndDays(artSchedule);

        if (this.globalType() === ArtSetup.DAYS) {
            // It has custom dates

            if (dates.length > 0) {
                const weekdays: Weekdays[] = [];

                dates.forEach((date) => {
                    const day = getWeekDayFromDate(new Date(date + DateFormat.START_HOUR));
                    weekdays.push(day);
                });

                return new FormControl(
                    {
                        value: weekdays,
                        disabled: false,
                    },
                    [Validators.required]
                );
            }
            // It has custom days
            if (days.length > 0) {
                return new FormControl(
                    {
                        value: days.map((day) => stringToWeekDayAbbr(day)),
                        disabled: false,
                    },
                    [Validators.required]
                );
            }
        } else if (this.globalType() === ArtSetup.DATES) {
            // It has custom dates
            if (dates.length > 0) {
                return new FormControl(
                    {
                        value: dates,
                        disabled: false,
                    },
                    [Validators.required]
                );
            }

            // It has custom days
            if (days.length > 0) {
                const weekdays = days.map((day) => stringToWeekDayAbbr(day));

                const dates = weekdays
                    .map((day) => {
                        if (day === null) return null;
                        return getDatesFromWeekDay(day, this.minDateInput(), this.maxDateInput());
                    })
                    .filter((date) => date !== null)
                    .flatMap((date) => date)
                    .map((date) => Dates.format(date, DateFormat.DATE_01));

                return new FormControl(
                    {
                        value: dates,
                        disabled: false,
                    },
                    [Validators.required]
                );
            }
        }
        return new FormControl();
    }

    public belongToExcludeDays(day: Weekdays): boolean {
        if (!this.exclude?.days) return false;
        return this.exclude.days.includes(day);
    }

    public openMenu(matMenuTrigger: MatMenuTrigger): void {
        this.isMenuOpen = true;
        this.currentTrigger = matMenuTrigger;
        this.currentTrigger.openMenu();
    }
}
