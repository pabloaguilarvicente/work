/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { ChildrenTemporaryArt } from '@modules/admin/cms/arts/arts.model';
import {
    ART_TYPES_WITH_IMMUTABLE_DURATION,
    childrenAreInmutable,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { cloneDeep, filter, isNil, isNull, keyBy } from 'lodash-es';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

import { OpportunityArtDates } from '../../../arts/opportunities-arts.model';
import { ArtDates } from '../../../faces/opportunities-faces.model';
import { OpportunityFaceArtDates, OpportunityFacesWithArts } from '../../distribution.model';
import { ArtsManagmentErrors } from './arts-list.model';

export interface ArtAssignmentEvent {
    sd_face_id: number;
    sd_face_art_dates: OpportunityFaceArtDates[];
}

export interface ArtUnassigmentEvent {
    sd_face_id: number;
    sd_art_date_id: number;
}

interface SaveFns {
    parseToAddFn: (cfid: number, adid: number) => any;
    onAddFn: (data: any) => Observable<any>;
    onDeleteFn: (id: number, cfid: number) => Observable<any>;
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

    private afterAssignArt$: Subject<ArtAssignmentEvent> = new Subject<ArtAssignmentEvent>();

    public get afterAssignArt(): Observable<ArtAssignmentEvent> {
        return this.afterAssignArt$.asObservable();
    }

    public set afterAssignArt(value: ArtAssignmentEvent) {
        this.afterAssignArt$.next(value);
    }

    private afterUnassignArt$: Subject<ArtUnassigmentEvent> = new Subject<ArtUnassigmentEvent>();

    public get afterUnassignArt(): Observable<ArtUnassigmentEvent> {
        return this.afterUnassignArt$.asObservable();
    }

    public set afterUnassignArt(value: ArtUnassigmentEvent) {
        this.afterUnassignArt$.next(value);
    }

    /**
     * Map of the modifications made to the distribution
     * key: opportunity_face_id|opportunityFaceArtDate_id
     * value: OpportunityFaceArtDates[] - List of arts assigned to the face, if id is nil, means that the face was not added to the database
     * yet, so we need to add the face to the database, if the id is different from nil, means that the face was already added to the database, so we need
     * to delete it.
     */
    public faceArtsModified: Map<string, Map<string, OpportunityFaceArtDates>> = new Map<
        string,
        Map<string, OpportunityFaceArtDates>
    >();

    /**
     * Store the additions and deletions of the arts assigned to the faces. It help to avoid calling the API for adding and art that will
     * be deleted in the same request or deleting an art that will be added in the same request.
     * @param opportunityFaceId : number - Id of the campaign face
     * @param opportunityFaceArtDates : OpportunityFaceArtDates[] - List of arts modified on the campaign face
     */
    public saveFaceArtsModified(opportunityFaceId: number, opportunityFaceArtDates: OpportunityFaceArtDates[]): void {
        opportunityFaceArtDates.forEach((opportunityFaceArtDate) => {
            //If the face it is already on the map, means that if we are adding, now we are removing, so we do nothing.
            //If we are removing, now we are adding, so we do nothing.
            const value = this.faceArtsModified
                .get(opportunityFaceId.toString())
                ?.get(opportunityFaceArtDate.date.id.toString());

            if (isNil(value)) {
                if (!this.faceArtsModified.has(opportunityFaceId.toString())) {
                    this.faceArtsModified.set(opportunityFaceId.toString(), new Map<string, OpportunityFaceArtDates>());
                }

                const inner = this.faceArtsModified.get(opportunityFaceId.toString())!;

                inner.set(opportunityFaceArtDate.date.id.toString(), opportunityFaceArtDate);
            } else {
                const inner = this.faceArtsModified.get(opportunityFaceId.toString())!;
                inner.delete(opportunityFaceArtDate.date.id.toString());

                if (inner.size === 0) {
                    this.faceArtsModified.delete(opportunityFaceId.toString());
                }
            }
        });
    }

    public getArtFromFace(
        opportunityFaceId: number,
        opportunityArtDateId: number
    ): OpportunityFaceArtDates | null | undefined {
        return this.faceArtsModified.get(opportunityFaceId.toString())?.get(opportunityArtDateId.toString());
    }

    public getArtDuration(opportunityFaceId: number, opportunityArtDateId: number): number | null | undefined {
        const art = this.getArtFromFace(opportunityFaceId, opportunityArtDateId);
        if (
            art?.art_temporary.type === FileTypes.video ||
            art?.art_temporary.type === FileTypes.sequence ||
            art?.art_temporary.type === FileTypes.carousel
        ) {
            return null;
        }

        if (isNil(art)) return null;
        return Number(art.duration);
    }

    public getFaceArtsModified(
        opportunityFaceId: number,
        artDateId?: number
    ): OpportunityFaceArtDates[] | null | undefined {
        if (isNil(artDateId)) {
            const value = this.faceArtsModified.get(opportunityFaceId.toString());
            if (isNil(value)) return null;
            return Array.from(value.values());
        }
        const value = this.faceArtsModified.get(opportunityFaceId.toString())?.get(artDateId.toString());
        if (isNil(value)) return null;
        return [value];
    }

    public getArtsToAddAndDelete(fns: SaveFns): {
        add: Observable<any>[];
        delete: Observable<any>[];
    } {
        const requests$ = {
            add: [] as Observable<any>[],
            delete: [] as Observable<any>[],
        };
        const bodyToAddArts: any[] = [];

        const values = Array.from(this.faceArtsModified.entries()).flatMap(([opportunityFaceId, innerMap]) =>
            Array.from(innerMap.entries()).map(([opportunityArtDateId, faceArtDate]) => ({
                opportunity_face_id: Number(opportunityFaceId),
                opportunity_art_date_id: Number(opportunityArtDateId),
                face_art_date: faceArtDate,
            }))
        );

        values.forEach(({ opportunity_face_id, opportunity_art_date_id, face_art_date }) => {
            if (isNil(face_art_date)) return;
            // Just added on the frontend
            if (face_art_date.id === 0 || isNil(face_art_date.id)) {
                const parsed = fns.parseToAddFn(opportunity_face_id, opportunity_art_date_id);
                if (parsed) {
                    bodyToAddArts.push(parsed);
                }
            } else {
                requests$.add.push(fns.onDeleteFn(face_art_date.id, opportunity_face_id));
            }
        });

        if (bodyToAddArts.length > 0) {
            requests$.delete.push(fns.onAddFn(bodyToAddArts));
        }

        return requests$;
    }

    get missingArtsFromFaceMap(): Map<number, OpportunityArtDates[]> | null {
        return this.missingArtsFromFaceMap$.getValue();
    }

    get onMapChanges(): Observable<Map<number, OpportunityArtDates[]> | null> {
        return this.missingArtsFromFaceMap$.asObservable();
    }

    /**
     * Initialize the missing arts map
     * @param arts : OpportunityArtDates[] - List of arts with dates assigned to the campaign
     * @param opportunityFacesWithArts : OpportunityFacesWithArts[] - List of faces with arts assigned to the campaign
     */
    public init(arts: OpportunityArtDates[], opportunityFacesWithArts: OpportunityFacesWithArts[]): void {
        const missingArts: Map<number, OpportunityArtDates[]> = cloneDeep(this.missingArtsFromFaceMap) || new Map();
        opportunityFacesWithArts.forEach((opportunityFace) => {
            if (!opportunityFace.arts || opportunityFace.arts.length === 0) {
                missingArts.set(opportunityFace.id, arts);
                return;
            }

            const artsAssignedToFaces = keyBy(opportunityFace.arts, 'date.id');

            missingArts.set(
                opportunityFace.id,
                filter(arts, (art) => {
                    return !artsAssignedToFaces[art.id];
                })
            );
        });

        this.missingArtsFromFaceMap$.next(missingArts);
    }

    /**
     * When we unassign an art from a face, we need to add an art to the missing arts for the face
     * @param opportunityFaceId : number - Id of the face
     * @param art : OpportunityFaceArt - Art to be added to the missingartsfromface arts map
     */
    public onUnassignArtFromFace(opportunityFaceId?: number, art?: OpportunityArtDates): boolean {
        if (!opportunityFaceId || !art || !this.missingArtsFromFaceMap) return false;
        const currentArts = this.missingArtsFromFaceMap?.get(opportunityFaceId);

        const newArts = [...(currentArts ?? []), art];

        this.missingArtsFromFaceMap.set(opportunityFaceId, newArts);

        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);

        return true;
    }

    public unassignArtFromFace(
        opportunityFace: OpportunityFacesWithArts,
        art: OpportunityFaceArtDates
    ): OpportunityFaceArtDates[] | null {
        const artDate = this.opportunityFaceArtDate2CampaignArtDates(art);
        const cannotUnassign = this.unassignRules(opportunityFace, artDate);

        if (cannotUnassign) return null;
        const result = this.onUnassignArtFromFace(opportunityFace.id, artDate);

        this.saveFaceArtsModified(opportunityFace.id, [art]);
        if (result) {
            this.afterUnassignArt = {
                sd_face_id: opportunityFace.id,
                sd_art_date_id: artDate.id,
            };
        }

        const filtered = opportunityFace.arts?.filter((face_art) => face_art.date.id !== art.date.id) ?? [];
        return filtered;
    }

    private unassignRules(
        opportunityFace: OpportunityFacesWithArts,
        art: OpportunityArtDates
    ): ArtsManagmentErrors | null {
        if (
            !opportunityFace.arts ||
            opportunityFace.arts.length === 0 ||
            !opportunityFace.arts.some((face_art) => face_art.date.id === art.id)
        ) {
            return ArtsManagmentErrors.NOT_ASSIGNED;
        }

        return null;
    }

    /**
     * When we assign an art to a face, we need to remove an art from the missing arts for the face
     * @param opportunityFaceId : number - Id of the face
     * @param opportunityArtDateIds : number - Ids of the arts to be removed
     */
    public onAssignArtToFace(opportunityFaceId?: number, opportunityArtDateIds?: number[]): boolean {
        if (!opportunityFaceId || !opportunityArtDateIds || !this.missingArtsFromFaceMap) return false;

        const currentArts = this.missingArtsFromFaceMap.get(opportunityFaceId);

        if (!currentArts) return false;

        const newArts = filter(currentArts, (art) => !opportunityArtDateIds.includes(art.id));

        this.missingArtsFromFaceMap.set(opportunityFaceId, newArts);

        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);

        return true;
    }

    public assignArtToFace(
        opportunityFace: OpportunityFacesWithArts,
        arts: OpportunityFaceArtDates[]
    ): OpportunityFaceArtDates[] | null {
        const assignedArts: OpportunityFaceArtDates[] = [];

        arts.forEach((art) => {
            const cannotAssign = this.assignationRules(
                opportunityFace,
                art.date.id,
                art.art_temporary,
                art.date.children
            );

            if (!isNull(cannotAssign)) {
                return;
            }

            const result = this.onAssignArtToFace(opportunityFace.id, [art.date.id]);

            if (result) {
                assignedArts.push(art);
            }
        });

        if (assignedArts.length === 0) return null;

        this.saveFaceArtsModified(opportunityFace.id, arts);

        this.afterAssignArt = {
            sd_face_id: opportunityFace.id,
            sd_face_art_dates: assignedArts,
        };

        return assignedArts;
    }

    public assignationRules(
        opportunityFace: OpportunityFacesWithArts,
        artDateId: number,
        art: ArtDates,
        children?: ChildrenTemporaryArt[]
    ): ArtsManagmentErrors | null {
        if (opportunityFace.face.type_element === ElementTypes.digital) {
            if (
                opportunityFace.arts &&
                opportunityFace.arts.length > 0 &&
                opportunityFace.arts.some((face_art) => face_art.date.id === artDateId)
            ) {
                return ArtsManagmentErrors.ALREADY_ASSIGNED;
            }

            const checkDuration =
                ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.type) || childrenAreInmutable(children);

            if (checkDuration && art.duration && art.duration < opportunityFace.face.setting.arts_minimum_duration) {
                return ArtsManagmentErrors.DURATION_LOWER_THAN_MIN;
            }
        } else if (opportunityFace.face.type_element === ElementTypes.static) {
            if (opportunityFace.arts?.length === 1) {
                return ArtsManagmentErrors.STATIC_FACE_LIMIT;
            }
            if (![FileTypes.image].includes(art.type)) {
                return ArtsManagmentErrors.ART_TYPE_NOT_ACCEPTED;
            }
        }
        return null;
    }

    /**
     * Remove all the missing arts for the face
     * @param opportunityFaceId : number - Id of the face
     */
    onDeleteFace(opportunityFaceId: number): void {
        if (!this.missingArtsFromFaceMap) return;
        this.faceArtsModified.delete(opportunityFaceId.toString());

        this.missingArtsFromFaceMap.delete(opportunityFaceId);
        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    /**
     * Add a new face to the missing arts map
     * @param opportunityFaceId : number - Id of the face
     */
    onAddFace(opportunityFaceId: number, opportunityArtDates: OpportunityArtDates[]): void {
        if (!this.missingArtsFromFaceMap) return;

        this.missingArtsFromFaceMap.set(opportunityFaceId, opportunityArtDates);
        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    /**
     * Clear the missing arts map
     */
    clear(): void {
        this.missingArtsFromFaceMap$.next(null);
        this.faceArtsModified.clear();
    }

    onCancel(): void {
        this.faceArtsModified.clear();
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
     * Delete an art from the missing arts map
     * @param opportunityArtDateId : number - Id of the campaign art date to be removed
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
     * Converts a OpportunityFaceArtDates object to a OpportunityArtDates object.
     */
    public opportunityFaceArtDate2CampaignArtDates(
        opportunityFaceArtDate: OpportunityFaceArtDates
    ): OpportunityArtDates {
        return {
            id: opportunityFaceArtDate.date.id,
            start_date: opportunityFaceArtDate.date.start_date,
            finish_date: opportunityFaceArtDate.date.finish_date,
            art_temporary: opportunityFaceArtDate.art_temporary,
            opportunity: opportunityFaceArtDate.opportunity,
            created_at: opportunityFaceArtDate.date.created_at,
            updated_at: opportunityFaceArtDate.date.updated_at,
            children: opportunityFaceArtDate.date.children,
        };
    }
}
