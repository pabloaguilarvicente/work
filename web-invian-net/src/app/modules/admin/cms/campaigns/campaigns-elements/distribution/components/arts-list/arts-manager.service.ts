/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@angular/core';
import { FileTypes } from '@invian/components/media-files/media-files.models';
import { Art, ChildrenArt } from '@modules/admin/cms/arts/arts.model';
import { CampaignArtDates } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import {
    ART_TYPES_WITH_IMMUTABLE_DURATION,
    childrenAreInmutable,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.helpers';
import { ArtsManagmentErrors } from '@modules/admin/cms/campaigns/campaigns-elements/distribution/components/arts-list/arts-list.model';
import {
    CampaignFaceArtDates,
    CampaignFacesWithArts,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { ElementTypes } from '@modules/pages/organization/notifications/notifications.models';
import { cloneDeep, filter, isNil, isNull, keyBy } from 'lodash-es';
import { BehaviorSubject, Observable, Subject } from 'rxjs';

export interface ArtAssignmentEvent {
    sd_face_id: number;
    sd_face_art_dates: CampaignFaceArtDates[];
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
     * key: campaignFaceId
     */
    private missingArtsFromFaceMap$: BehaviorSubject<Map<number, CampaignArtDates[]> | null> = new BehaviorSubject<Map<
        number,
        CampaignArtDates[]
    > | null>(null);

    public current(): Map<number, CampaignArtDates[]> | null {
        return this.missingArtsFromFaceMap$.getValue();
    }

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
     * key: campaign_face_id|campaignFaceArtDate_id
     * value: CampaignFaceArtDates[] - List of arts assigned to the face, if id is nil, means that the face was not added to the database
     * yet, so we need to add the face to the database, if the id is different from nil, means that the face was already added to the database, so we need
     * to delete it.
     */
    public faceArtsModified: Map<string, Map<string, CampaignFaceArtDates>> = new Map<
        string,
        Map<string, CampaignFaceArtDates>
    >();

    /**
     * Store the additions and deletions of the arts assigned to the faces. It help to avoid calling the API for adding and art that will
     * be deleted in the same request or deleting an art that will be added in the same request.
     * @param campaignFaceId : number - Id of the campaign face
     * @param campaignFaceArtDates : CampaignFaceArtDates[] - List of arts modified on the campaign face
     */
    public saveFaceArtsModified(campaignFaceId: number, campaignFaceArtDates: CampaignFaceArtDates[]): void {
        campaignFaceArtDates.forEach((campaignFaceArtDate) => {
            //If the face it is already on the map, means that if we are adding, now we are removing, so we do nothing.
            //If we are removing, now we are adding, so we do nothing.
            const value = this.faceArtsModified
                .get(campaignFaceId.toString())
                ?.get(campaignFaceArtDate.date.id.toString());

            if (isNil(value)) {
                if (!this.faceArtsModified.has(campaignFaceId.toString())) {
                    this.faceArtsModified.set(campaignFaceId.toString(), new Map<string, CampaignFaceArtDates>());
                }

                const inner = this.faceArtsModified.get(campaignFaceId.toString())!;

                inner.set(campaignFaceArtDate.date.id.toString(), campaignFaceArtDate);
            } else {
                const inner = this.faceArtsModified.get(campaignFaceId.toString())!;
                inner.delete(campaignFaceArtDate.date.id.toString());

                if (inner.size === 0) {
                    this.faceArtsModified.delete(campaignFaceId.toString());
                }
            }
        });
    }

    public getArtFromFace(campaignFaceId: number, campaignArtDateId: number): CampaignFaceArtDates | null | undefined {
        return this.faceArtsModified.get(campaignFaceId.toString())?.get(campaignArtDateId.toString());
    }

    public getArtDuration(opportunityFaceId: number, opportunityArtDateId: number): number | null | undefined {
        const art = this.getArtFromFace(opportunityFaceId, opportunityArtDateId);

        if (
            art?.art.type === FileTypes.video ||
            art?.art.type === FileTypes.sequence ||
            art?.art.type === FileTypes.carousel
        ) {
            return null;
        }

        if (isNil(art)) return null;

        return Number(art.duration);
    }

    public getFaceArtsModified(campaignFaceId: number, artDateId?: number): CampaignFaceArtDates[] | null | undefined {
        if (isNil(artDateId)) {
            const value = this.faceArtsModified.get(campaignFaceId.toString());
            if (isNil(value)) return null;
            return Array.from(value.values());
        }
        const value = this.faceArtsModified.get(campaignFaceId.toString())?.get(artDateId.toString());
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

        const values = Array.from(this.faceArtsModified.entries()).flatMap(([campaignFaceId, innerMap]) =>
            Array.from(innerMap.entries()).map(([campaignArtDateId, faceArtDate]) => ({
                campaign_face_id: Number(campaignFaceId),
                campaign_art_date_id: Number(campaignArtDateId),
                face_art_date: faceArtDate,
            }))
        );

        values.forEach(({ campaign_face_id, campaign_art_date_id, face_art_date }) => {
            if (isNil(face_art_date)) return;
            // Just added on the frontend
            if (face_art_date.id === 0 || isNil(face_art_date.id)) {
                const parsed = fns.parseToAddFn(campaign_face_id, campaign_art_date_id);
                if (parsed) {
                    bodyToAddArts.push(parsed);
                }
            } else {
                requests$.delete.push(fns.onDeleteFn(face_art_date.id, campaign_face_id));
            }
        });

        if (bodyToAddArts.length > 0) {
            requests$.add.push(fns.onAddFn(bodyToAddArts));
        }

        return requests$;
    }

    get missingArtsFromFaceMap(): Map<number, CampaignArtDates[]> | null {
        return this.missingArtsFromFaceMap$.getValue();
    }

    get onMapChanges(): Observable<Map<number, CampaignArtDates[]> | null> {
        return this.missingArtsFromFaceMap$.asObservable();
    }

    /**
     * Initialize the missing arts map
     * @param arts : CampaignArtDates[] - List of arts with dates assigned to the campaign
     * @param campaignFacesWithArts : CampaignFacesWithArts[] - List of faces with arts assigned to the campaign
     */
    public init(arts: CampaignArtDates[], campaignFacesWithArts: CampaignFacesWithArts[]): void {
        const missingArts: Map<number, CampaignArtDates[]> = cloneDeep(this.missingArtsFromFaceMap) || new Map();
        campaignFacesWithArts.forEach((campaignFace) => {
            if (!campaignFace.arts || campaignFace.arts.length === 0) {
                missingArts.set(campaignFace.id, arts);
                return;
            }

            const artsAssignedToFaces = keyBy(campaignFace.arts, 'date.id');

            missingArts.set(
                campaignFace.id,
                filter(arts, (art) => {
                    return !artsAssignedToFaces[art.id];
                })
            );
        });

        this.missingArtsFromFaceMap$.next(missingArts);
    }

    /**
     * When we unassign an art from a face, we need to add an art to the missing arts for the face
     * @param campaignFaceId : number - Id of the face
     * @param art : CampaignFaceArt - Art to be added to the missingartsfromface arts map
     */
    public onUnassignArtFromFace(campaignFaceId?: number, art?: CampaignArtDates): boolean {
        if (!campaignFaceId || !art || !this.missingArtsFromFaceMap) return false;
        const currentArts = this.missingArtsFromFaceMap?.get(campaignFaceId);

        const newArts = [...(currentArts ?? []), art];

        this.missingArtsFromFaceMap.set(campaignFaceId, newArts);

        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);

        return true;
    }

    public unassignArtFromFace(
        campaignFace: CampaignFacesWithArts,
        art: CampaignFaceArtDates
    ): CampaignFaceArtDates[] | null {
        const artDate = this.campaignFaceArtDate2CampaignArtDates(art);
        const cannotUnassign = this.unassignRules(campaignFace, artDate);

        if (cannotUnassign) return null;
        const result = this.onUnassignArtFromFace(campaignFace.id, artDate);

        this.saveFaceArtsModified(campaignFace.id, [art]);
        if (result) {
            this.afterUnassignArt = {
                sd_face_id: campaignFace.id,
                sd_art_date_id: artDate.id,
            };
        }

        const filtered = campaignFace.arts?.filter((face_art) => face_art.date.id !== art.date.id) ?? [];
        return filtered;
    }

    private unassignRules(campaignFace: CampaignFacesWithArts, art: CampaignArtDates): ArtsManagmentErrors | null {
        if (
            !campaignFace.arts ||
            campaignFace.arts.length === 0 ||
            !campaignFace.arts.some((face_art) => face_art.date.id === art.id)
        ) {
            return ArtsManagmentErrors.NOT_ASSIGNED;
        }

        return null;
    }

    /**
     * When we assign an art to a face, we need to remove an art from the missing arts for the face
     * @param campaignFaceId : number - Id of the face
     * @param campaignArtDateIds : number - Ids of the arts to be removed
     */
    public onAssignArtToFace(campaignFaceId?: number, campaignArtDateIds?: number[]): boolean {
        if (!campaignFaceId || !campaignArtDateIds || !this.missingArtsFromFaceMap) return false;

        const currentArts = this.missingArtsFromFaceMap.get(campaignFaceId);

        if (!currentArts) return false;

        const newArts = filter(currentArts, (art) => !campaignArtDateIds.includes(art.id));

        this.missingArtsFromFaceMap.set(campaignFaceId, newArts);

        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);

        return true;
    }

    public assignArtToFace(
        campaignFace: CampaignFacesWithArts,
        arts: CampaignFaceArtDates[]
    ): CampaignFaceArtDates[] | null {
        const assignedArts: CampaignFaceArtDates[] = [];

        arts.forEach((art) => {
            const cannotAssign = this.assignationRules(campaignFace, art.date.id, art.art, art.date.children);

            if (!isNull(cannotAssign)) {
                return;
            }

            const result = this.onAssignArtToFace(campaignFace.id, [art.date.id]);

            if (result) {
                assignedArts.push(art);
            }
        });

        if (assignedArts.length === 0) return null;

        this.saveFaceArtsModified(campaignFace.id, arts);
        this.afterAssignArt = {
            sd_face_id: campaignFace.id,
            sd_face_art_dates: assignedArts,
        };

        return assignedArts;
    }

    public assignationRules(
        campaignFace: CampaignFacesWithArts,
        artDateId: number,
        art: Art,
        children?: ChildrenArt[]
    ): ArtsManagmentErrors | null {
        if (campaignFace.face.type_element === ElementTypes.digital) {
            if (
                campaignFace.arts &&
                campaignFace.arts.length > 0 &&
                campaignFace.arts.some((face_art) => face_art.date.id === artDateId)
            ) {
                return ArtsManagmentErrors.ALREADY_ASSIGNED;
            }

            const checkDuration =
                ART_TYPES_WITH_IMMUTABLE_DURATION.includes(art.type) || childrenAreInmutable(children);

            if (checkDuration && art.duration && art.duration < campaignFace.face.setting.arts_minimum_duration) {
                return ArtsManagmentErrors.DURATION_LOWER_THAN_MIN;
            }
        } else if (campaignFace.face.type_element === ElementTypes.static) {
            if (campaignFace.arts?.length === 1) {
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
     * @param campaignFaceId : number - Id of the face
     */
    onDeleteFace(campaignFaceId: number): void {
        if (!this.missingArtsFromFaceMap) return;
        this.faceArtsModified.delete(campaignFaceId.toString());

        this.missingArtsFromFaceMap.delete(campaignFaceId);
        this.missingArtsFromFaceMap$.next(this.missingArtsFromFaceMap);
    }

    /**
     * Add a new face to the missing arts map
     * @param campaignFaceId : number - Id of the face
     */
    onAddFace(campaignFaceId: number, campaignArtDates: CampaignArtDates[]): void {
        if (!this.missingArtsFromFaceMap) return;

        this.missingArtsFromFaceMap.set(campaignFaceId, campaignArtDates);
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

    onAddArt(art: CampaignArtDates) {
        if (!this.missingArtsFromFaceMap) return;

        const currentMap = this.missingArtsFromFaceMap;

        for (const [key, value] of currentMap.entries()) {
            currentMap.set(key, [...value, art]);
        }

        this.missingArtsFromFaceMap$.next(currentMap);
    }

    /**
     * Delete an art from the missing arts map
     * @param campaignArtDateId : number - Id of the campaign art date to be removed
     */
    onDeleteArt(campaignArtDateId: number) {
        if (!this.missingArtsFromFaceMap) return;

        const currentMap = this.missingArtsFromFaceMap;

        for (const [key, value] of currentMap.entries()) {
            currentMap.set(
                key,
                filter(value, (art) => art.id !== campaignArtDateId)
            );
        }

        this.missingArtsFromFaceMap$.next(currentMap);
    }

    /**
     * Converts a CampaignFaceArtDates object to a CampaignArtDates object.
     */
    public campaignFaceArtDate2CampaignArtDates(campaignFaceArtDate: CampaignFaceArtDates): CampaignArtDates {
        return {
            id: campaignFaceArtDate.date.id,
            start_date: campaignFaceArtDate.date.start_date,
            finish_date: campaignFaceArtDate.date.finish_date,
            art: campaignFaceArtDate.art,
            campaign: campaignFaceArtDate.campaign,
            created_at: campaignFaceArtDate.date.created_at,
            updated_at: campaignFaceArtDate.date.updated_at,
            children: campaignFaceArtDate.date.children,
        };
    }
}
