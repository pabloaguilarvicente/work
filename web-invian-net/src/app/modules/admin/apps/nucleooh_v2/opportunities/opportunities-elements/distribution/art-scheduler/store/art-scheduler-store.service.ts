import { Injectable } from '@angular/core';
import { UnitExclution } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import { ScheduleDay } from '@modules/admin/settings/general/schedules/schedules.model';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtSchedulerStore {
    private _unitExclude: BehaviorSubject<Map<number, UnitExclution> | null> = new BehaviorSubject<Map<
        number,
        UnitExclution
    > | null>(null);

    /**
     * Store the relation between the unit_id and the schedule_id
     */
    private _unitSchedules: BehaviorSubject<Map<number, ScheduleDay[]> | null> = new BehaviorSubject<Map<
        number,
        ScheduleDay[]
    > | null>(null);

    public restart: Subject<void> = new Subject<void>();

    public get unitExclude(): Observable<Map<number, UnitExclution> | null> {
        return this._unitExclude.asObservable();
    }

    public set unitExclude(value: Map<number, UnitExclution>) {
        this._unitExclude.next(value);
    }

    public set unitSchedules(value: Map<number, ScheduleDay[]>) {
        this._unitSchedules.next(value);
    }

    public get unitSchedules(): Observable<Map<number, ScheduleDay[]> | null> {
        return this._unitSchedules.asObservable();
    }

    clear() {
        this._unitExclude.next(null);
        this._unitSchedules.next(null);
    }
}
