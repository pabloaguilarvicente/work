/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { DateRange } from '@invian/pipes/dates/dates.models';
import {
    flattenDatesAndDays,
    OpportunityArtSchedule,
    OpportunityArtSchedulerPayload,
    UnitExclution,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import { ArtSchedulerAPIService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/services/art-scheduler.service';
import { ArtSchedulerChangesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/store/art-scheduler-changes.service';
import { ArtSchedulerStore } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/store/art-scheduler-store.service';
import { CustomReproductionsFacadeService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions-facade.service';
import { ArtsManagerService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/components/arts-list/arts-manager.service';
import { OpportunityFacesWithArts } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/distribution.model';
import { OpportunitiesFacesService } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.service';
import { mapDaysAndDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.helper';
import {
    mapExcludeDates,
    mapExcludeDays,
    mapFullExcludedTimes,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/mapper/art-scheduler.mapper';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { SchedulesService } from '@modules/admin/settings/general/schedules/schedules.service';
import { UnitDevice } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.model';
import { UnitsDevicesService } from '@modules/admin/settings/inventory/units/dialogs/unit-device-dialog/units-devices.service';
import { DistributionChange } from '@shared/distribution/models/distribution-change.model';
import { sendObservablesInSequence } from '@shared/functions/sequence-observables';
import { ResponseI } from '@shared/models/response.models';
import { groupBy, isNil, partition } from 'lodash';
import { catchError, map, Observable, of, Subject, switchMap, takeUntil, tap } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtSchedulerService {
    private deviceWithUnit: Record<number, number> = {};
    private onDestroy = new Subject<void>();

    public finishLoading$ = new Subject<void>();

    /**
     * Constructor
     */
    constructor(
        private artSchedulerStore: ArtSchedulerStore,
        private artSchedulerApi: ArtSchedulerAPIService,
        private schedulesService: SchedulesService,
        private unitsDevicesService: UnitsDevicesService,
        private artSchedulerChanges: ArtSchedulerChangesService,
        private artsManagerService: ArtsManagerService,
        private opportunityFaceService: OpportunitiesFacesService,
        private customReproductionFacadeService: CustomReproductionsFacadeService
    ) {
        this.opportunityFaceService.onDelete.pipe(takeUntil(this.onDestroy)).subscribe((faces) => {
            const current = this.artSchedulerChanges.current();

            faces.forEach((face) => {
                current.remove(face);
                this.customReproductionFacadeService.remove(face);
            });

            this.artSchedulerChanges.changes = current;
        });

        this.artsManagerService.afterUnassignArt.pipe(takeUntil(this.onDestroy)).subscribe((arts) => {
            const current = this.artSchedulerChanges.current();
            current.remove(arts.sd_face_id, arts.sd_art_date_id);
            this.artSchedulerChanges.changes = current;

            this.customReproductionFacadeService.remove(arts.sd_face_id, arts.sd_art_date_id);
        });
    }

    public clear() {
        this.artSchedulerStore.clear();
        this.deviceWithUnit = {};
        this.artSchedulerChanges.clear();
        this.customReproductionFacadeService.clear();
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    public getChange(key: number, innerKey: number): Partial<OpportunityArtSchedule>[] | undefined {
        return this.artSchedulerChanges.getChange(key, innerKey);
    }

    /**
     * Obtains an array of requests to be sent to the API related to the customizations of reproductions
     * per day. This only happens due to the necessity of changing the custom reproductions based on the
     * changes in the times in the schedule.
     * @returns : Observable<any>[] - Array of requests
     */
    public getRemainingCustomReproductionsChanges(): Observable<any>[] {
        return this.customReproductionFacadeService.getRemainingCustomReproductionsChanges();
    }

    public getChanges(type: 'dates' | 'days'): Observable<any>[] {
        const changes = this.artSchedulerChanges.getChanges(type);

        const requests: Observable<any>[] = [];

        for (const [key, value] of Object.entries(changes)) {
            if (isNil(value)) continue;

            if (key === 'add') {
                const valueTyped = value as OpportunityArtSchedulerPayload[];
                if (!valueTyped.length) continue;
                requests.push(this.createSchedule(valueTyped));
            }

            if (key === 'remove') {
                const valueTyped = value as number[];

                valueTyped.forEach((id) => {
                    requests.push(this.artSchedulerApi.delete(id));
                });
            }

            if (key === 'update') {
                const valueTyped = value as Record<string, OpportunityArtSchedulerPayload>;

                for (const [id, OpportunityArtSchedule] of Object.entries(valueTyped)) {
                    requests.push(this.artSchedulerApi.update(Number(id), OpportunityArtSchedule));
                }
            }
        }

        return requests;
    }

    public hasChanges(): boolean {
        return this.artSchedulerChanges.hasChanges();
    }

    public createSchedule(
        data: OpportunityArtSchedulerPayload | OpportunityArtSchedulerPayload[]
    ): Observable<ResponseI<OpportunityArtSchedule>> {
        return this.artSchedulerApi.create(data);
    }

    /**
     * Get the unique units and gets their face art ids, then get the schedules for every unit,
     * ,after that, get the custom schedules and save them to the store
     * @param dataSource : OpportunityFacesWithArts - Every face with its arts
     * @returns Observable - Return the observable of the init custom schedule
     */
    public initSchedules(
        dataSource: OpportunityFacesWithArts[],
        start: string | Date,
        end: string | Date
    ): Observable<void> {
        let unitExclude = new Map<number, UnitExclution>();

        this.artSchedulerStore.unitExclude.subscribe((map) => {
            unitExclude = new Map(map);
        });

        const digitalFaces = dataSource.filter((face) => face.face.type_element === 'digital');

        const units = Object.keys(groupBy(digitalFaces, 'unit.id')).map((id) => Number(id));

        const fads: Record<
            number,
            {
                sd_face_id: number;
                sd_art_date_id: number;
            }
        > = {};

        digitalFaces.forEach((face) =>
            face.arts
                ?.filter((art) => art.with_schedule)
                .forEach((art) => {
                    fads[art.id] = {
                        sd_face_id: face.id,
                        sd_art_date_id: art.date.id,
                    };
                })
        );

        if (units.length === 0) {
            return this.initCustomSchedule(fads);
        }

        return this.getUnitSchedules(units).pipe(
            switchMap((map) => {
                const exclusion: Map<number, UnitExclution> = new Map<number, UnitExclution>();

                Array.from(map.entries()).forEach(([key, value]: [number, ScheduleDay[]]) => {
                    exclusion.set(key, {
                        dates: mapExcludeDates(start, end, value),
                        days: mapExcludeDays(value),
                        times: mapFullExcludedTimes(value),
                    });
                });

                this.artSchedulerStore.unitExclude = new Map([...unitExclude, ...exclusion]);

                this.artSchedulerStore.unitSchedules = map;

                return this.initCustomSchedule(fads);
            })
        );
    }

    public restart() {
        this.artSchedulerStore.restart.next();
    }

    public updateSchedule(id: number, data: Partial<OpportunityArtSchedulerPayload>) {
        return this.artSchedulerApi.update(id, data);
    }

    public getCustomSchedule(key: number, number: number): Partial<OpportunityArtSchedule>[] | undefined {
        return this.artSchedulerChanges.getCustomSchedule(key, number);
    }

    private getUnitSchedules(unitIds: number[]): Observable<Map<number, ScheduleDay[]>> {
        let unitSchedules$ = new Map<number, ScheduleDay[]>();

        this.artSchedulerStore.unitSchedules.subscribe((map) => {
            if (!map) return;
            unitSchedules$ = new Map(map);
        });

        const schedulesToFetch = unitIds.filter((unit) => !unitSchedules$.has(unit));

        if (schedulesToFetch.length === 0) {
            return of(unitSchedules$);
        }

        const params = {
            units: schedulesToFetch,
            fields: ['id', 'schedule.id', 'unit'],
            paginate: false,
        };
        return this.unitsDevicesService.getAll(params).pipe(
            switchMap((devices) => {
                return this.handleUnitDevices(devices.data);
            }),
            switchMap((unitSchedules) => {
                return of(unitSchedules ?? new Map<number, ScheduleDay[]>());
            })
        );
    }

    /**
     * Determines which unit devices has been already fetched, and get the information for the rest.
     * Also, saves the information to the store
     * @param devices : UnitDevice[] - Array of unit devices
     * @returns
     */
    private handleUnitDevices(devices: UnitDevice[]): Observable<Map<number, ScheduleDay[]> | null> {
        if (devices.length === 0) return of(null);

        let unitSchedules = new Map<number, ScheduleDay[]>();

        this.artSchedulerStore.unitSchedules.subscribe((map) => {
            if (!map) return;
            unitSchedules = new Map(map);
        });

        const [saved, toFetch] = partition(devices, (device) => !isNil(this.deviceWithUnit[device.id!]));

        const devicesGrouped = toFetch.length > 0 ? Array.from(Object.values(groupBy(toFetch, 'schedule.id'))) : [];

        const scheduleSegmentsRequests$ = devicesGrouped.map((devices) => {
            this.deviceWithUnit[devices[0].id!] = devices[0].unit!.id;

            return this.schedulesService
                .getSchedulesSegments(devices[0].schedule!.id!, {
                    fields: ['id', 'hours', 'day'],
                })
                .pipe(
                    map((schedule) => {
                        devices.forEach((device) => {
                            unitSchedules.set(device.unit!.id, schedule.data);
                        });
                    })
                );
        });

        return sendObservablesInSequence(scheduleSegmentsRequests$).pipe(
            tap(() => {
                if (saved.length > 0) {
                    saved.forEach((device) => {
                        const schedule = this.deviceWithUnit[device.id!]
                            ? unitSchedules.get(this.deviceWithUnit[device.id!])
                            : [];
                        if (schedule) {
                            unitSchedules.set(device.unit!.id, schedule);
                        }
                    });
                }
            }),
            map(() => {
                return unitSchedules;
            })
        );
    }

    private initCustomSchedule(
        fads: Record<
            number,
            {
                sd_face_id: number;
                sd_art_date_id: number;
            }
        >
    ): Observable<void> {
        const keys = Object.keys(fads).map((key) => Number(key));

        if (keys.length === 0) {
            this.finishLoading$.next();
            return of(undefined);
        }

        const parmas = {
            faces_arts: keys,
            paginate: false,
        };
        return this.artSchedulerApi.get(parmas).pipe(
            map((res) => {
                const grouped = groupBy(res.data, 'face_art.id');

                for (const [key, value] of Object.entries(grouped)) {
                    this.artSchedulerChanges.set({
                        key: fads[Number(key)].sd_face_id,
                        innerKey: fads[Number(key)].sd_art_date_id,
                        value: value,
                    });
                }

                this.finishLoading$.next();
            }),
            catchError(() => {
                this.finishLoading$.next();
                return of(undefined);
            })
        );
    }

    public getIncludedDates(
        sd_face_id: number,
        sd_art_date_id: number,
        range: DateRange<Date>,
        type: 'original' | 'current' = 'current'
    ): string[] | null {
        const current = this.artSchedulerChanges.current() ?? new DistributionChange<Record<string, number>>();
        const values = current.getInner(sd_face_id, sd_art_date_id, type) ?? null;

        if (!values) return null;

        const { days, dates } = flattenDatesAndDays(values);
        const datesInHere = mapDaysAndDates(days, dates, range, 'dates');

        return datesInHere;
    }
}
