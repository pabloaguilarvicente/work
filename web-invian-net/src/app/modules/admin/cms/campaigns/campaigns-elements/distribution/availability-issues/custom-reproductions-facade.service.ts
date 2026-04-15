/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { CustomReproductionsApiService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions-api.service';
import { CustomReproductionsChangesService } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions-changes.service';
import {
    CustomReproductionPayload,
    CustomReproductions,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/availability-issues/custom-reproductions.model';
import { CampaignFacesWithArts } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { DistributionChange } from '@shared/distribution/models/distribution-change.model';
import { find, groupBy, isNil, mapValues, some } from 'lodash';
import { Observable, map } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CustomReproductionsFacadeService {
    /**
     * key: campaign_face_art_id
     * value:
     *    key: date_at
     *    value: {
     *       id: number
     *       sale_value: number
     *      date_at: string
     *    }
     * }
     */

    private mapArtDates: Record<
        string,
        {
            sd_face_id: number;
            sd_art_date_id: number;
        }
    > = {};

    constructor(
        private customReproductionsAPI: CustomReproductionsApiService,
        private customReproductionsChange: CustomReproductionsChangesService
    ) {}

    public getCustomReproductionPerDay(
        sd_face_id: number,
        sd_art_date_id: number,
        type: 'current' | 'original' = 'current'
    ): Record<string, number> | null {
        const total = this.customReproductionsChange.current()?.getInner(sd_face_id, sd_art_date_id, type);
        if (total === undefined) return null;

        return mapValues(total, (v) => v.sale_value);
    }

    public addCustomValues(
        campaign_face_id: number,
        campaign_face_art_date_id: number,
        customReproductions: CustomReproductions[]
    ): void {
        const currentReproductions =
            this.customReproductionsChange.current() ?? new DistributionChange<Record<string, CustomReproductions>>();

        const obj = customReproductions.reduce(
            (acc, reproduction) => ({
                ...acc,
                [reproduction.date_at]: reproduction,
            }),
            {}
        );
        currentReproductions.set(campaign_face_id, campaign_face_art_date_id, obj);

        this.customReproductionsChange.changes = currentReproductions;
    }

    public remove(key: number, innerKey?: number): void {
        const current = this.customReproductionsChange.current() ?? new DistributionChange<Record<string, number>>();

        current.remove(key, innerKey);
        this.customReproductionsChange.changes = current;
    }

    public init(campaign_face_arts: CampaignFacesWithArts[]): Observable<CustomReproductions[]> {
        const withCustomReproductions: number[] = [];

        campaign_face_arts.forEach((campaignFaceArt) => {
            campaignFaceArt.arts?.forEach((art) => {
                if (!art.with_reproductions) return;
                withCustomReproductions.push(art.id);
            });
        });

        if (withCustomReproductions.length === 0) {
            return new Observable<CustomReproductions[]>((observer) => {
                observer.next([]);
                observer.complete();
            });
        }

        return this.customReproductionsAPI
            .getAll({
                faces_arts: withCustomReproductions,
                paginate: false,
            })
            .pipe(
                map((response) => {
                    const groupedByCampaignFaceArtId = groupBy(response.data, 'campaigns_faces_arts_id') as Record<
                        string,
                        CustomReproductions[]
                    >;

                    Array.from(Object.entries(groupedByCampaignFaceArtId)).forEach(
                        ([campaignFaceArtId, customReproductions]) => {
                            const campaignFace = find(campaign_face_arts, (obj) =>
                                some(obj.arts ?? [], { id: Number(campaignFaceArtId) })
                            );
                            if (!campaignFace) return;

                            const artDateId = find(campaignFace.arts, (obj) => obj.id === Number(campaignFaceArtId))
                                ?.date.id;
                            if (!artDateId) return;

                            this.mapArtDates[campaignFaceArtId] = {
                                sd_face_id: campaignFace.id,
                                sd_art_date_id: artDateId,
                            };

                            this.addCustomValues(campaignFace.id, artDateId, customReproductions);
                        }
                    );

                    return response.data;
                })
            );
    }

    public getCustomReproductions(campaign_face_art_id: number, date: string): CustomReproductions | undefined {
        if (!campaign_face_art_id || !this.mapArtDates[campaign_face_art_id.toString()]) {
            return undefined;
        }
        const { sd_face_id, sd_art_date_id } = this.mapArtDates[campaign_face_art_id.toString()];
        const reproductions = this.customReproductionsChange.getCustomReproductions(sd_face_id, sd_art_date_id, date);
        if (!reproductions) return undefined;
        return reproductions[date];
    }

    public getCustomReproductionSaleValue(campaign_face_art_id?: number, date?: string): number {
        if (!campaign_face_art_id || !this.mapArtDates[campaign_face_art_id.toString()]) {
            return 0;
        }
        const { sd_face_id, sd_art_date_id } = this.mapArtDates[campaign_face_art_id.toString()];
        const reproductions = this.customReproductionsChange.getCustomReproductions(sd_face_id, sd_art_date_id, date);
        if (!reproductions) return 0;
        if (date) {
            return reproductions[date] ? reproductions[date].sale_value : 0;
        }

        let total = 0;
        Object.values(reproductions).forEach((reproduction) => {
            total += reproduction.sale_value;
        });

        return total;
    }

    public getRemainingCustomReproductionsChanges(): Observable<any>[] {
        const changes = this.customReproductionsChange.getChanges();

        const requests: Observable<any>[] = [];

        for (const [key, value] of Object.entries(changes)) {
            if (isNil(value)) continue;
            if (key === 'add') {
                const valueTyped = value as CustomReproductionPayload[];

                if (!valueTyped.length) continue;

                requests.push(this.customReproductionsAPI.create(valueTyped));
            }

            if (key === 'remove') {
                const valueTyped = value as number[];
                valueTyped.forEach((id) => {
                    requests.push(this.customReproductionsAPI.delete(id));
                });
            }

            if (key === 'update') {
                const valueTyped = value as Record<string, CustomReproductionPayload>;

                for (const [id, reproductions] of Object.entries(valueTyped)) {
                    requests.push(this.customReproductionsAPI.update(Number(id), reproductions));
                }
            }
        }

        return requests;
    }

    public getChangeAndRemoveIt(
        key: number,
        innerKey: number,
        customReproductionsAfterIncompatibilities: Record<string, number>
    ): Omit<CustomReproductionPayload, 'campaigns_faces_arts_id'>[] | undefined {
        return this.customReproductionsChange.getChangeAndRemoveIt(
            key,
            innerKey,
            customReproductionsAfterIncompatibilities
        );
    }

    public getUpdateChangeAndRemoveIt(
        key: number,
        innerKey: number,
        customReproductionsAfterIncompatibilities: Record<string, number>,
        campaign_face_art_id: number
    ): Observable<any>[] {
        const changes = this.customReproductionsChange.getUpdateChangeAndRemoveIt(
            key,
            innerKey,
            customReproductionsAfterIncompatibilities,
            campaign_face_art_id
        );

        const requests: Observable<any>[] = [];

        for (const [key, value] of Object.entries(changes)) {
            if (isNil(value)) continue;

            if (key === 'add') {
                const valueTyped = value as CustomReproductionPayload[];
                if (!valueTyped.length) continue;
                requests.push(this.customReproductionsAPI.create(valueTyped));
            }

            if (key === 'remove') {
                const valueTyped = value as number[];
                valueTyped.forEach((id) => {
                    requests.push(this.customReproductionsAPI.delete(id));
                });
            }

            if (key === 'update') {
                const valueTyped = value as Record<string, CustomReproductionPayload>;

                for (const [id, reproductions] of Object.entries(valueTyped)) {
                    requests.push(this.customReproductionsAPI.update(Number(id), reproductions));
                }
            }
        }

        return requests;
    }

    public clear(): void {
        this.customReproductionsChange.clear();
        this.mapArtDates = {};
    }
}
