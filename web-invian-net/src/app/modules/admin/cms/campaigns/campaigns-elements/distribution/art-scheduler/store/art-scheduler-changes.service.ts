import { Injectable } from '@angular/core';
import { Weekdays } from '@invian/components/day-selector/day-select.model';
import { DateRange } from '@invian/pipes/dates/dates.models';
import {
    detectChanges,
    isScheduleEqual,
    mapDaysAndDates,
    parseSchedule,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.helper';
import {
    ArtSchedule,
    ArtSchedulerPayload,
    flattenDatesAndDays,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { CampaignFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { DistributionChange, DistributionChangeAdd } from '@shared/distribution/models/distribution-change.model';
import { toPayload } from '@shared/functions/array-utils';
import { cloneDeep, isEqual, isNil } from 'lodash';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtSchedulerChangesService {
    private changes$: BehaviorSubject<DistributionChange<Partial<ArtSchedule>[]>> = new BehaviorSubject<
        DistributionChange<Partial<ArtSchedule>[]>
    >(new DistributionChange<Partial<ArtSchedule>[]>());

    public get changes(): Observable<DistributionChange<Partial<ArtSchedule>[]>> {
        return this.changes$.asObservable();
    }

    public set changes(value: DistributionChange<Partial<ArtSchedule>[]>) {
        this.changes$.next(value);
    }

    public current(): DistributionChange<Partial<ArtSchedule>[]> {
        return this.changes$.getValue();
    }

    public addChanges(key: number, innerKey: number, value: Partial<ArtSchedule>[] | undefined): void {
        const current = this.current() ?? new DistributionChange<Partial<ArtSchedule>[]>();
        current.addChanges(key, innerKey, value);

        this.changes$.next(current);
    }

    public set(added: DistributionChangeAdd<Partial<ArtSchedule>[]>): void {
        const current = this.current() ?? new DistributionChange<Partial<ArtSchedule>[]>();

        current.set(added.key, added.innerKey, added.value);
        this.changes$.next(current);
    }

    /**
     *
     * @param added : DistributionChangeAdd<Partial<ArtSchedule>[]> - Object with the dates or days being added. Times has to be always undefined.
     * @param range
     * @param type
     * @param unitSchedule
     * @returns
     */
    public updateScheduleChange(
        added: DistributionChangeAdd<Partial<ArtSchedule>[]>,
        range: DateRange<Date>,
        type: 'dates' | 'days',
        unitSchedule: ScheduleDay[]
    ): void {
        const current = this.current() ?? new DistributionChange<Partial<ArtSchedule>[]>();

        if (!added.value) {
            this.addChanges(added.key, added.innerKey, added.value);
            return;
        }

        let currentInner = cloneDeep(current.getInner(added.key, added.innerKey, 'current'));

        if (isNil(currentInner)) {
            currentInner = [];
        }

        const addedFlatten = flattenDatesAndDays(added.value);
        const originalFlatten = flattenDatesAndDays(currentInner ?? []);

        if (type === 'days') {
            const mappedOriginalDays = mapDaysAndDates(
                originalFlatten.days,
                originalFlatten.dates,
                range,
                type
            ) as Weekdays[];
            const mappedAddedDays = mapDaysAndDates(addedFlatten.days, addedFlatten.dates, range, type);
            const changes = detectChanges(mappedOriginalDays, mappedAddedDays);

            currentInner = currentInner.map((d) => {
                const mapped = mapDaysAndDates(d.days ?? [], d.dates ?? [], range, type);
                return {
                    ...d,
                    dates: undefined,
                    days: mapped,
                };
            });

            if (changes.removed.length > 0) {
                currentInner = currentInner.map((d) => ({
                    ...d,
                    days: d.days?.filter((day) => !changes.removed.includes(day)) ?? [],
                    dates: undefined,
                }));
            }

            if (changes.added.length > 0) {
                currentInner = this.handleAddDays(currentInner, changes.added as Weekdays[], added.value![0].face_art);
            }

            const originalInnerParsed = parseSchedule(currentInner, unitSchedule, type, range, false);

            this.addChanges(added.key, added.innerKey, originalInnerParsed);

            return;
        }

        if (type === 'dates') {
            const mappedOriginalDates = mapDaysAndDates(originalFlatten.days, originalFlatten.dates, range, type);
            const mappedAddedDates = mapDaysAndDates(addedFlatten.days, addedFlatten.dates, range, type);

            const changes = detectChanges(mappedOriginalDates, mappedAddedDates);

            currentInner = currentInner.map((d) => {
                const mapped = mapDaysAndDates(d.days ?? [], d.dates ?? [], range, type);
                return {
                    ...d,
                    dates: mapped,
                    days: undefined,
                };
            });

            if (changes.removed.length > 0) {
                currentInner = currentInner.map((d) => ({
                    ...d,
                    dates: d.dates?.filter((d) => !changes.removed.includes(d)),
                    days: undefined,
                }));
            }

            if (changes.added.length > 0) {
                currentInner = this.handleAddDates(currentInner, changes.added, added.value![0].face_art);
            }

            const currentInnerParsed = parseSchedule(currentInner, unitSchedule, type, range, false);

            this.addChanges(added.key, added.innerKey, currentInnerParsed);

            return;
        }
    }

    public handleAddDates(
        originalInner: Partial<ArtSchedule>[],
        adding: string[],
        face_art?: CampaignFaceArtDates
    ): Partial<ArtSchedule>[] {
        const timesUndefinedIdx = originalInner.findIndex((d) => isNil(d.times) || d.times.length === 0);

        if (timesUndefinedIdx >= 0) {
            originalInner[timesUndefinedIdx] = {
                ...originalInner[timesUndefinedIdx],
                dates: [...(originalInner[timesUndefinedIdx].dates ?? []), ...adding],
                face_art,
            };
        } else {
            originalInner.push({ dates: adding, days: undefined, face_art });
        }

        return originalInner;
    }

    public handleAddDays(
        originalInner: Partial<ArtSchedule>[],
        adding: Weekdays[],
        face_art?: CampaignFaceArtDates
    ): Partial<ArtSchedule>[] {
        const timesUndefinedIdx = originalInner.findIndex((d) => isNil(d.times) || d.times.length === 0);

        if (timesUndefinedIdx >= 0) {
            originalInner[timesUndefinedIdx] = {
                ...originalInner[timesUndefinedIdx],
                days: [...(originalInner[timesUndefinedIdx].days ?? []), ...adding],
                dates: undefined,
                face_art,
            };
        } else {
            originalInner.push({ dates: undefined, days: adding, face_art });
        }

        return originalInner;
    }

    public getCustomSchedule(key: number, innerKey: number): Partial<ArtSchedule>[] | undefined {
        return this.current().getInner(key, innerKey);
    }

    public getChange(key: number, innerKey: number): Partial<ArtSchedule>[] | undefined {
        return this.current().getInnerChange(key, innerKey);
    }

    public getChanges(type: 'dates' | 'days'): {
        add?: ArtSchedulerPayload[];
        remove?: number[];
        update?: Record<string, ArtSchedulerPayload>;
    } {
        const map = this.current().map;

        const requests: {
            add: ArtSchedulerPayload[];
            remove: number[];
            update: Record<string, ArtSchedulerPayload>;
        } = {
            add: [],
            remove: [],
            update: {},
        };

        for (const value of map.values()) {
            for (const innerValue of value.values()) {
                // Is its a new custom schedule for a not stored art, it has to be managed by DistributionComponent.getToSave
                if (innerValue.current && !innerValue.current[0].face_art?.id) {
                    continue;
                }

                if (isEqual(innerValue.original, innerValue.current)) {
                    continue;
                }

                // If the current is undefined, means that the user has selected the default schedule, then we delete
                // every existing schedule in the art
                if (isNil(innerValue.current) && !isNil(innerValue.original)) {
                    const ids: number[] = innerValue.original.map((d) => d.id).filter((d) => !isNil(d)) as number[];
                    requests.remove.push(...ids);
                    continue;
                }

                // If the current is not undefined, but the original it is, means that the user has selected a custom schedule for the
                // first time
                if (isNil(innerValue.original)) {
                    requests.add.push(
                        ...(innerValue.current ?? []).map(
                            (d) =>
                                ({
                                    campaigns_faces_arts_id: d.face_art?.id,
                                    dates: type === 'dates' ? toPayload(d.dates) : undefined,
                                    days: type === 'days' ? toPayload(d.days) : undefined,
                                    times: toPayload(d.times),
                                }) as ArtSchedulerPayload
                        )
                    );
                    continue;
                }

                // Update every custom schedule
                innerValue.current?.forEach((d, index) => {
                    const original = innerValue.original?.[index];
                    if (!original || !original.id || isScheduleEqual(original, d)) {
                        return;
                    }
                    requests.update[original.id] = {
                        dates: type === 'dates' ? toPayload(d.dates) : undefined,
                        days: type === 'days' ? toPayload(d.days) : undefined,
                        times: toPayload(d.times),
                    } as ArtSchedulerPayload;
                });

                if (innerValue.current!.length > innerValue.original!.length) {
                    //  Delete schedules that are not useful now
                    innerValue.current!.slice(innerValue.original!.length).forEach((schedule) => {
                        if (!schedule.face_art?.id) return;
                        requests.add.push({
                            campaigns_faces_arts_id: schedule.face_art?.id,
                            dates: type === 'dates' ? toPayload(schedule.dates) : undefined,
                            days: type === 'days' ? toPayload(schedule.days) : undefined,
                            times: toPayload(schedule.times),
                        } as ArtSchedulerPayload);
                    });
                } else if (innerValue.current!.length < innerValue.original!.length) {
                    // Create new schedules
                    innerValue.original!.slice(innerValue.current!.length).forEach((schedule) => {
                        if (!schedule.id) return;
                        requests.remove.push(schedule.id);
                    });
                }
            }
        }

        return {
            add: requests.add.length > 0 ? requests.add : undefined,
            remove: requests.remove.length > 0 ? requests.remove : undefined,
            update: Object.keys(requests.update).length > 0 ? requests.update : undefined,
        };
    }

    public hasChanges(): boolean {
        return this.current().hasChanges();
    }

    public clear(): void {
        this.changes$.next(new DistributionChange<Partial<ArtSchedule>[]>());
    }
}
