/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    CampaignFaceArtDates,
    CampaignFaceArtDatesCreate,
    CampaignFaceArtDatesParams,
    DistributionCriteriaAddArtsRequest,
    DistributionCriteriaAddArtsResponse,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/distribution.model';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CampaignsDistributionService {
    private _distribution: BehaviorSubject<Map<number, CampaignFaceArtDates[]> | null> = new BehaviorSubject<Map<
        number,
        CampaignFaceArtDates[]
    > | null>(null);

    get distribution(): Observable<Map<number, CampaignFaceArtDates[]> | null> {
        return this._distribution.asObservable();
    }

    set distribution(value: Map<number, CampaignFaceArtDates[]> | null) {
        this._distribution.next(value);
    }

    clear(): void {
        this._distribution.next(null);
    }

    constructor(private http: HttpClient) {}

    getAll(params?: Partial<CampaignFaceArtDatesParams>): Observable<ResponseI<CampaignFaceArtDates[]>> {
        const endpoint = `campaigns/units/faces/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<CampaignFaceArtDates[]>>(endpoint);
    }

    create(
        value: CampaignFaceArtDatesCreate | CampaignFaceArtDatesCreate[]
    ): Observable<ResponseI<CampaignFaceArtDates>> {
        const endpoint = 'campaigns/units/faces/arts/dates';
        return this.http.post<ResponseI<CampaignFaceArtDates>>(endpoint, value);
    }

    update(id: number, value: Partial<CampaignFaceArtDatesCreate>): Observable<ResponseI<CampaignFaceArtDates>> {
        const endpoint = `campaigns/units/faces/arts/dates/${id}`;
        return this.http.put<ResponseI<CampaignFaceArtDates>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `campaigns/units/faces/arts/dates/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getCustomCampaignsFacesArtsAvailability(params: any): Observable<ResponseI<any>> {
        const endpoint = `custom/campaigns/units/faces/availability${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any[]>>(endpoint);
    }

    assignArtToMultipleFaces(body: DistributionCriteriaAddArtsRequest[]): Observable<ResponseI<any>> {
        const endpoint = `custom/campaigns/distribution`;
        return this.http.post<ResponseI<any[]>>(endpoint, body);
    }

    unassignArtToMultipleFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequest
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `custom/campaigns/distribution/${campaignId}`;
        return this.http.delete<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, {
            body,
        });
    }

    replaceArtAssignedToFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequest | DistributionCriteriaAddArtsRequest[]
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `custom/campaigns/distribution/${campaignId}`;
        return this.http.put<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    scheduleArtToMultipleFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequest
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `custom/campaigns/distribution/${campaignId}`;
        return this.http.post<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }
}
