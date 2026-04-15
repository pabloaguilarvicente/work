import { Injectable } from '@angular/core';
import { computeCustomReproductions } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions.helper';
import {
    OpportunityCustomReproduction,
    OpportunityCustomReproductionPayload,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/availability-issues/custom-reproductions.model';
import { DistributionChange, DistributionChangeAdd } from '@shared/distribution/models/distribution-change.model';
import { mergeRecords } from '@shared/functions/map-process';
import { isNil, mapValues, pickBy } from 'lodash';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CustomReproductionsChangesService {
    private changes$: BehaviorSubject<DistributionChange<Record<string, OpportunityCustomReproduction>>> =
        new BehaviorSubject<DistributionChange<Record<string, OpportunityCustomReproduction>>>(
            new DistributionChange<Record<string, OpportunityCustomReproduction>>()
        );

    public get changes(): Observable<DistributionChange<Record<string, OpportunityCustomReproduction>>> {
        return this.changes$.asObservable();
    }

    public set changes(value: DistributionChange<Record<string, OpportunityCustomReproduction>>) {
        this.changes$.next(value);
    }

    public current(): DistributionChange<Record<string, OpportunityCustomReproduction>> {
        return this.changes$.getValue();
    }

    public addChanges(
        key: number,
        innerKey: number,
        value: Record<string, OpportunityCustomReproduction> | undefined
    ): void {
        const current = this.current() ?? new DistributionChange<Record<string, number>>();
        current.addChanges(key, innerKey, value);

        this.changes$.next(current);
    }

    public getInner(
        sd_face_id: number,
        sd_art_date_id: number,
        type: 'current' | 'original' = 'current'
    ): Record<string, OpportunityCustomReproduction> {
        return this.current().getInner(sd_face_id, sd_art_date_id, type) ?? {};
    }

    public set(added: DistributionChangeAdd<Record<string, OpportunityCustomReproduction>>): void {
        const current = this.current() ?? new DistributionChange<Record<string, number>>();

        current.set(added.key, added.innerKey, added.value);
        this.changes$.next(current);
    }

    /**
     * @remarks
     * **THIS METHOD REMOVE THE KEY FROM THE MAP. It should be only used when saving.**
     * @param key : number - Id of the sd face
     * @param innerKey : number - Id of the art date
     * @param customReproductionsAfterIncompatibilities : Record<string, number> - Incompatibilitie with the availability
     * @returns
     */
    public getChangeAndRemoveIt(
        key: number,
        innerKey: number,
        customReproductionsAfterIncompatibilities: Record<string, number>
    ): Omit<OpportunityCustomReproductionPayload, 'opportunities_faces_arts_id'>[] | undefined {
        const change = this.current().getInnerChange(key, innerKey) ?? {};
        const mergeObjs = mergeRecords(
            mapValues(change, (v) => v.sale_value),
            customReproductionsAfterIncompatibilities
        );

        // Remove it because its already validated
        const current = this.current() ?? new DistributionChange<Record<string, number>>();

        current.remove(key, innerKey);
        this.changes = current;
        const formatedObj = mapValues(mergeObjs, ([computed, max]) => {
            if (computed === undefined && max !== undefined) {
                return max;
            }
            if (max === undefined && computed !== undefined) {
                return computed;
            }

            if ((max ?? 0) > (computed ?? 0)) {
                return computed ?? 0;
            }

            return max ?? 0;
        });

        return computeCustomReproductions(formatedObj);
    }

    public getUpdateChangeAndRemoveIt(
        key: number,
        innerKey: number,
        customReproductionsAfterIncompatibilities: Record<string, number>,
        campaign_faces_arts_id: number
    ): {
        add?: OpportunityCustomReproductionPayload[];
        remove?: number[];
        update?: Record<string, OpportunityCustomReproductionPayload>;
    } {
        const current = this.current();
        const inner = current.getInnerChange(key, innerKey) ?? {};

        const mergeObjs: Record<string, OpportunityCustomReproduction> = {};

        Object.entries(inner).forEach(([key, value]) => {
            const incompatibility = customReproductionsAfterIncompatibilities[key];
            mergeObjs[key] = value.sale_value > incompatibility ? { ...value, sale_value: incompatibility } : value;
        });

        Object.entries(customReproductionsAfterIncompatibilities).forEach(([key, value]) => {
            const merged = mergeObjs[key];
            if (!merged) {
                mergeObjs[key] = {
                    sale_value: value,
                    date_at: key,
                    opportunities_faces_arts_id: campaign_faces_arts_id,
                };
            }
        });

        current.remove(key, innerKey);
        this.changes = current;

        return this.getInnerChange(key, innerKey, mergeObjs) ?? {};
    }

    public getChanges(): {
        add?: OpportunityCustomReproductionPayload[];
        remove?: number[];
        update?: Record<string, OpportunityCustomReproductionPayload>;
    } {
        const requests: {
            add: OpportunityCustomReproductionPayload[];
            remove: number[];
            update: Record<string, OpportunityCustomReproductionPayload>;
        } = {
            add: [],
            remove: [],
            update: {},
        };

        const current = this.current().map ?? new Map<number, Record<string, number>>();

        for (const [key, value] of current.entries()) {
            for (const innerKey of value.keys()) {
                const obj = this.getInnerChange(key, innerKey);

                if (obj.add) {
                    requests.add.push(...obj.add);
                }

                if (obj.remove) {
                    requests.remove.push(...obj.remove);
                }

                if (obj.update) {
                    requests.update = { ...requests.update, ...obj.update };
                }
            }
        }

        return {
            add: requests.add.length > 0 ? requests.add : undefined,
            remove: requests.remove.length > 0 ? requests.remove : undefined,
            update: Object.keys(requests.update).length ? requests.update : undefined,
        };
    }

    private getInnerChange(
        key: number,
        innerKey: number,
        currentParsed?: Record<string, OpportunityCustomReproduction>
    ): {
        add?: OpportunityCustomReproductionPayload[];
        remove?: number[];
        update?: Record<string, OpportunityCustomReproductionPayload>;
    } {
        const original = this.current().getInner(key, innerKey, 'original');
        const current = currentParsed ?? this.current().getInner(key, innerKey, 'current');

        const add: OpportunityCustomReproductionPayload[] = [];
        const remove: number[] = [];
        const update: Record<string, OpportunityCustomReproductionPayload> = {};

        const comparison = mergeRecords(original ?? {}, current ?? {});

        Array.from(Object.values(comparison)).forEach((value) => {
            if (value[0]?.sale_value === value[1]?.sale_value) {
                return;
            }

            if (isNil(value[0]) && value[1]?.opportunities_faces_arts_id) {
                add.push({
                    opportunities_faces_arts_id: value[1].opportunities_faces_arts_id,
                    date_at: value[1].date_at,
                    sale_value: value[1].sale_value,
                });
            }

            if (isNil(value[1]) && value[0]?.id) {
                remove.push(value[0].id);
            }

            if (!isNil(value[0]) && value[0]?.id && !isNil(value[1])) {
                update[value[0].id.toString()] = {
                    opportunities_faces_arts_id: value[1].opportunities_faces_arts_id,
                    date_at: value[1].date_at,
                    sale_value: value[1].sale_value,
                };
            }
        });

        return {
            add: add.length > 0 ? add : undefined,
            remove: remove.length > 0 ? remove : undefined,
            update: Object.keys(update).length > 0 ? update : undefined,
        };
    }

    public getCustomReproductionsSaleValue(
        key: number,
        innerKey: number,
        date?: string
    ): Record<string, number> | undefined {
        const change = this.current().getInner(key, innerKey) ?? {};

        if (!date) {
            return mapValues(change, (v) => v.sale_value);
        }

        return mapValues(
            pickBy(change, (v) => v.date_at === date),
            (v) => v.sale_value
        );
    }

    public getCustomReproductions(
        key: number,
        innerKey: number,
        date?: string
    ): Record<string, OpportunityCustomReproduction> | undefined {
        const change = this.current().getInner(key, innerKey) ?? {};

        if (!date) {
            return change;
        }

        return pickBy(change, (v) => v.date_at === date);
    }

    public hasChanges(): boolean {
        return this.current().hasChanges();
    }

    public clear(): void {
        this.changes$.next(new DistributionChange<Record<string, OpportunityCustomReproduction>>());
    }
}
