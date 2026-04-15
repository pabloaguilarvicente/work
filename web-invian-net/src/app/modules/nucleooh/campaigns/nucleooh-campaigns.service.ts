import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { CampaignArt } from '@modules/admin/cms/campaigns/campaigns-elements/arts/campaigns-arts.model';
import { CampaignFace } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { CampaignSummary } from '@modules/admin/cms/campaigns/campaigns.models';
import {
    Campaign,
    CampaignChange,
    DistributionTypeRequest,
    DistributionTypeResponse,
} from '@modules/nucleooh/campaigns/campaigns.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class NucleoohCampaignService {
    public _assignedFacesMap: Map<number, CampaignFace> = new Map<number, CampaignFace>();

    private artsAssigned: BehaviorSubject<CampaignChange<CampaignArt>> = new BehaviorSubject<
        CampaignChange<CampaignArt>
    >({
        action: null,
        value: null,
        currentValue: [],
    });

    /**
     * This behavior subject is used to recover the assigned faces of a campaign only the first
     * time that faces campaign is loaded
     */
    private assignedFaces: BehaviorSubject<CampaignFace[]> = new BehaviorSubject<CampaignFace[]>([]);

    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get assignedFacesValue(): CampaignFace[] {
        return Array.from(this._assignedFacesMap.values());
    }

    get assignedFacesValue$(): Observable<CampaignFace[]> {
        return this.assignedFaces.asObservable();
    }

    set assignedFacesNext(value: CampaignFace[]) {
        for (const campaignFace of value) {
            this._assignedFacesMap.set(campaignFace.face.id, campaignFace);
        }
        this.assignedFaces.next(value);
    }

    get artsAssigned$(): Observable<CampaignChange<CampaignArt>> {
        return this.artsAssigned.asObservable();
    }

    set artsAssignedNext(value: CampaignChange<CampaignArt>) {
        this.artsAssigned.next(value);
    }

    cleanData() {
        this.assignedFaces.next([]);

        this.artsAssigned.next({
            action: null,
            value: null,
            currentValue: [],
        });
        this._assignedFacesMap = new Map<number, CampaignFace>();
    }

    clearCache(): void {
        this._assignedFacesMap.clear();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    // Basic HTTP methods for campaigns
    getCampaigns(params?: QueryParams): Observable<PaginatedResponse<Campaign[]>> {
        const endpoint = `nucleooh/v2/advertiser/campaigns${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Campaign[]>>(endpoint);
    }

    find(id: number, params?: QueryParams): Observable<ResponseI<Campaign>> {
        const endpoint = `nucleooh/v2/advertiser/campaigns/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Campaign>>(endpoint);
    }

    // Basic HTTP methods for campaigns arts
    getCampaignsArts(params?: QueryParams): Observable<PaginatedResponse<CampaignArt[]>> {
        const endpoint = `nucleooh/v2/advertiser/campaigns/arts${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<CampaignArt[]>>(endpoint);
    }

    // Basic HTTP methods for campaigns faces
    getCampaignsUnitsFaces(params?: QueryParams): Observable<PaginatedResponse<CampaignFace[]>> {
        const endpoint = `nucleooh/v2/advertiser/campaigns/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<CampaignFace[]>>(endpoint);
    }

    // Basic HTTP methods for arts assigned to faces
    getCampaignFaceArt(params?: QueryParams): Observable<ResponseI<CampaignArt[]>> {
        const endpoint = `nucleooh/v2/advertiser/campaigns/faces/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignArt[]>>(endpoint);
    }

    // Basic HTTP methods for distribution type
    getDistributionByType(params?: DistributionTypeRequest): Observable<ResponseI<DistributionTypeResponse[]>> {
        const endpoint = `nucleooh/v2/advertiser/units/faces/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<DistributionTypeResponse[]>>(endpoint);
    }

    getViiaLiveLicences(params?: QueryParams): Observable<ResponseI<LiveLicence[]>> {
        const endpoint = `nucleooh/v2/advertiser/live/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LiveLicence[]>>(endpoint);
    }

    getCampaignStatus(params?: QueryParams): Observable<ResponseI<CampaignSummary>> {
        const endpoint = `nucleooh/v2/advertiser/campaigns/grouped/status${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignSummary>>(endpoint);
    }
}
