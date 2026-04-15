import { Injectable } from '@angular/core';
import { SDFaceArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/sales-distribution/sales-distribution.model';
import { BehaviorSubject, Observable } from 'rxjs';

export interface DurationChangeEvent {
    duration: number;
    sd_art_date_id: number;
    sd_face_id: number;
}

/**
 * key: sd_face_id
 * value: {
 *     key: sd_art_date_id
 *     value: {
 *         original: number - original duration
 *         current: number - duration modified but not saved
 *     }
 * }
 */
export type CustomDurationChange = Record<
    number,
    Record<
        number,
        {
            original: number;
            current: number;
        }
    >
>;

@Injectable({
    providedIn: 'root',
})
export class ArtCustomDurationService {
    private customDurationStore$ = new BehaviorSubject<CustomDurationChange>({});

    public get customDurationStore(): Observable<CustomDurationChange> {
        return this.customDurationStore$.asObservable();
    }
    public set customDurationStore(durationChanges: CustomDurationChange) {
        this.customDurationStore$.next(durationChanges);
    }

    public currentValues(): CustomDurationChange {
        return this.customDurationStore$.getValue();
    }

    public invalid = false;
    public hasChanges = false;

    public addFaceArtDurations(id: number, arts: SDFaceArtDates[]): void {
        const durationChanges: CustomDurationChange = this.currentValues();
        arts.forEach((art) => {
            durationChanges[id] = durationChanges[id] || {};
            durationChanges[id][art.date.id] = {
                original: art.duration!,
                current: art.duration!,
            };
        });

        this.customDurationStore$.next(durationChanges);
    }

    public addChanges(event: DurationChangeEvent) {
        const durationChanges = this.customDurationStore$.getValue();
        durationChanges[event.sd_face_id] = durationChanges[event.sd_face_id] || {};
        durationChanges[event.sd_face_id][event.sd_art_date_id] =
            durationChanges[event.sd_face_id][event.sd_art_date_id] || {};
        durationChanges[event.sd_face_id][event.sd_art_date_id].current = event.duration;

        this.customDurationStore$.next(durationChanges);
        this.hasChanges = true;
    }

    public getValue(faceId: number, artDateId: number, toSave = true): number | undefined {
        const durationChanges = this.currentValues();

        if (toSave && durationChanges[faceId]?.[artDateId]) {
            durationChanges[faceId][artDateId].original = durationChanges[faceId][artDateId].current;

            this.customDurationStore$.next(durationChanges);
        }

        return durationChanges[faceId]?.[artDateId]?.current;
    }

    public getFaceCurrentDurations(faceId: number): Record<number, number> {
        const durationChanges = this.currentValues();
        const obj: Record<number, number> = {};
        for (const artDateId in durationChanges[faceId]) {
            obj[artDateId] = durationChanges[faceId][artDateId].current;
        }
        return obj;
    }

    public getChanges(): DurationChangeEvent[] {
        const changes: DurationChangeEvent[] = [];
        const durationChanges = this.currentValues();
        for (const faceId in durationChanges) {
            for (const artDateId in durationChanges[faceId]) {
                if (durationChanges[faceId][artDateId].original === durationChanges[faceId][artDateId].current)
                    continue;
                changes.push({
                    duration: durationChanges[faceId][artDateId].current,
                    sd_art_date_id: +artDateId,
                    sd_face_id: +faceId,
                });
            }
        }
        return changes;
    }

    public clear() {
        this.customDurationStore$.next({});
        this.invalid = false;
        this.hasChanges = false;
    }
}
