/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { OpportunityArtDates } from '@modules/nucleooh/opportunities/opportunities-elements/arts/opportunities-arts.model';
import {
    OpportunityFaceArtDates,
    OpportunityFacesWithArts,
} from '@modules/nucleooh/opportunities/opportunities-elements/distribution/distribution.model';
import { filter, get, isNil, keyBy, omit, set } from 'lodash-es';
import { BehaviorSubject, Observable } from 'rxjs';

interface SaveFns {
    onAddFn: (data: any) => Observable<any>;
    onDeleteFn: (id: number) => Observable<any>;
    parseToAddFn: (cfid: number, adid: number) => any;
}

@Injectable({
    providedIn: 'root',
})
export class ArtsManagerService {
    /**
     * Store wich arts are still not assigned to each assigned face
     * key: opportunityFaceId
     */
    private missingArtsFromFaceMap$: BehaviorSubject<Map<number, OpportunityArtDates[]> | null> =
        new BehaviorSubject<Map<number, OpportunityArtDates[]> | null>(null);

    /**
     * Map of the modifications made to the distribution
     * key: campaign_face_id|campaignFaceArtDate_id
     * value: CampaignFaceArtDates[] - List of arts assigned to the face, if id is 0, means that the face was not added to the database
     * yet, so we need to add the face to the database, if the id is different from 0, means that the face was already added to the database, so we need
     * to delete it.
     */
    public faceArtsModified: Record<string, Record<string, OpportunityFaceArtDates>> = {};

    get missingArtsFromFaceMap(): Map<number, OpportunityArtDates[]> | null {
        return this.missingArtsFromFaceMap$.getValue();
    }

    get onMapChanges(): Observable<Map<number, OpportunityArtDates[]> | null> {
        return this.missingArtsFromFaceMap$.asObservable();
    }

    /**
     * Clear the missing arts map
     */
    clear(): void {
        this.missingArtsFromFaceMap$.next(null);
        this.faceArtsModified = {};
    }

    public getArtFromFace(
        campaignFaceId: number,
        campaignArtDateId: number
    ): OpportunityFaceArtDates | null | undefined {
        const value = this.faceArtsModified[campaignFaceId]?.[campaignArtDateId];
        return value;
    }

    public getArtsToAddAndDelete(fns: SaveFns): Observable<any>[] {
        const requests$: Observable<any>[] = [];
        const bodyToAddArts: any[] = [];
        Object.keys(this.faceArtsModified).forEach((campaignFaceId) => {
            const faceArt = this.faceArtsModified[campaignFaceId];
            if (isNil(faceArt)) return;
            Object.keys(faceArt).forEach((campaignArtDateId) => {
                const faceArtDate = faceArt[campaignArtDateId];

                if (isNil(faceArtDate)) return;
                // Just added on the frontend
                if (faceArtDate.id === 0 || isNil(faceArtDate.id)) {
                    bodyToAddArts.push(fns.parseToAddFn(Number(campaignFaceId), Number(campaignArtDateId)));
                } else {
                    requests$.push(fns.onDeleteFn(faceArtDate.id));
                }
            });
        });

        if (bodyToAddArts.length > 0) {
            requests$.push(fns.onAddFn(bodyToAddArts));
        }

        return requests$;
    }

    public getFaceArtsModified(
        campaignFaceId: number,
        artDateId?: number
    ): OpportunityFaceArtDates[] | null | undefined {
        if (isNil(artDateId)) {
            const value = get(this.faceArtsModified, `${campaignFaceId}`);
            if (isNil(value)) return null;
            return Object.values(value);
        }
        const value = get(this.faceArtsModified, `${campaignFaceId}.${artDateId}`);
        if (isNil(value)) return null;
        return Object.values(value);
    }

    /**
     * Initialize the missing arts map
     * @param arts : OpportunityArtDates[] - List of arts with dates assigned to the opportunity
     * @param opportunityFacesWithArts : OpportunityFacesWithArts[] - List of faces with arts assigned to the opportunity
     */
    public init(arts: OpportunityArtDates[], opportunityFacesWithArts: OpportunityFacesWithArts[]): void {
        const missingArts: Map<number, OpportunityArtDates[]> = new Map<number, OpportunityArtDates[]>();
        opportunityFacesWithArts.forEach((opportunityFace) => {
            const artsFiltered = filter(arts, (art) => {
                return art.opportunity.id === opportunityFace.opportunity.id;
            });

            if (!opportunityFace.arts || opportunityFace.arts.length === 0) {
                missingArts.set(opportunityFace.id, artsFiltered);
                return;
            }

            const artsAssignedToFaces = keyBy(opportunityFace.arts, 'date.id');

            missingArts.set(
                opportunityFace.id,
                filter(artsFiltered, (art) => {
                    return !artsAssignedToFaces[art.id];
                })
            );
        });

        this.missingArtsFromFaceMap$.next(missingArts);
    }

    onAddArt(art: OpportunityArtDates) {
        if (!this.missingArtsFromFaceMap) return;

        const currentMap = this.missingArtsFromFaceMap;

        for (const [key, value] of currentMap.entries()) {
            currentMap.set(key, [...value, art]);
        }

        this.missingArtsFromFaceMap$.next(currentMap);
    }

    /**
     * Add a new face to the missing arts map
     * @param opportunityFaceId : number - Id of the face
     */
    onAddFace(opportunityFaceId: number, OpportunityArtDates: OpportunityArtDates[]): void {
        if (!this.missingArtsFromFaceMap) return;

        this.missingArtsFromFaceMap.set(opportunityFaceId, OpportunityArtDates);
        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    /**
     * When we assign an art to a face, we need to remove an art from the missing arts for the face
     * @param opportunityFaceId : number - Id of the face
     * @param opportunityArtDateIds : number - Ids of the arts to be removed
     */
    onAssignArtToFace(opportunityFaceId?: number, opportunityArtDateIds?: number[]): void {
        if (!opportunityFaceId || !opportunityArtDateIds || !this.missingArtsFromFaceMap) return;

        const currentArts = this.missingArtsFromFaceMap.get(opportunityFaceId);

        if (!currentArts) return;

        const newArts = filter(currentArts, (art) => !opportunityArtDateIds.includes(art.id));

        this.missingArtsFromFaceMap.set(opportunityFaceId, newArts);

        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    onCancel(): void {
        this.faceArtsModified = {};
    }

    /**
     * Delete an art from the missing arts map
     * @param opportunityArtDateId : number - Id of the opportunity art date to be removed
     */
    onDeleteArt(opportunityArtDateId: number) {
        if (!this.missingArtsFromFaceMap) return;

        const currentMap = this.missingArtsFromFaceMap;

        for (const [key, value] of currentMap.entries()) {
            currentMap.set(
                key,
                filter(value, (art) => art.id !== opportunityArtDateId)
            );
        }

        this.missingArtsFromFaceMap$.next(currentMap);
    }

    /**
     * Remove all the missing arts for the face
     * @param opportunityFaceId : number - Id of the face
     */
    onDeleteFace(opportunityFaceId: number): void {
        if (!this.missingArtsFromFaceMap) return;

        this.missingArtsFromFaceMap.delete(opportunityFaceId);
        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    /**
     * When we unassign an art from a face, we need to add an art to the missing arts for the face
     * @param opportunityFaceId : number - Id of the face
     * @param art : OpportunityFaceArt - Art to be added to the missingartsfromface arts map
     */
    onUnassignArtFromFace(opportunityFaceId?: number, art?: OpportunityArtDates): void {
        if (!opportunityFaceId || !art || !this.missingArtsFromFaceMap) return;
        const currentArts = this.missingArtsFromFaceMap?.get(opportunityFaceId);

        if (!currentArts) return;

        const newArts = [...currentArts, art];

        this.missingArtsFromFaceMap.set(opportunityFaceId, newArts);

        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    public saveFaceArtsModified(campaignFaceId: number, campaignFaceArtDates: OpportunityFaceArtDates[]): void {
        campaignFaceArtDates.forEach((campaignFaceArtDate) => {
            //If the face it is already on the map, means that if we are adding, now we are removing, so we do nothing.
            //If we are removing, now we are adding, so we do nothing.
            const key = `${campaignFaceId}.${campaignFaceArtDate.date.id}`;
            const value = get(this.faceArtsModified, key);

            if (isNil(value)) {
                if (isNil(this.faceArtsModified[campaignFaceId.toString()])) {
                    this.faceArtsModified[campaignFaceId.toString()] = {};
                }
                set(
                    this.faceArtsModified[campaignFaceId.toString()],
                    `${campaignFaceArtDate.date.id}`,
                    campaignFaceArtDate
                );
            } else {
                this.faceArtsModified = omit(this.faceArtsModified, key);
                if (Object.keys(this.faceArtsModified[campaignFaceId]).length === 0) {
                    this.faceArtsModified = omit(this.faceArtsModified, campaignFaceId.toString());
                }
            }
        });
    }
}
