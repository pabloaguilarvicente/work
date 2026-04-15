/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { ResponseI } from '@shared/models/response.models';
import { BehaviorSubject, Observable } from 'rxjs';

import {
    DistributionCriteriaAddArtsRequest,
    DistributionCriteriaAddArtsResponse,
    OpportunityFaceArtDates,
    OpportunityFaceArtDatesCreate,
    OpportunityFaceArtDatesParams,
} from './distribution.model';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesDistributionService {
    private _distribution: BehaviorSubject<Map<number, OpportunityFaceArtDates[]> | null> = new BehaviorSubject<Map<
        number,
        OpportunityFaceArtDates[]
    > | null>(null);

    get distribution(): Observable<Map<number, OpportunityFaceArtDates[]> | null> {
        return this._distribution.asObservable();
    }

    set distribution(value: Map<number, OpportunityFaceArtDates[]> | null) {
        this._distribution.next(value);
    }

    constructor(private http: HttpClient) {}

    getAll(params?: Partial<OpportunityFaceArtDatesParams>): Observable<ResponseI<OpportunityFaceArtDates[]>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/faces/arts/dates${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityFaceArtDates[]>>(endpoint);
    }

    create(
        value: OpportunityFaceArtDatesCreate | OpportunityFaceArtDatesCreate[]
    ): Observable<ResponseI<OpportunityFaceArtDates>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/faces/arts/dates';
        return this.http.post<ResponseI<OpportunityFaceArtDates>>(endpoint, value);
    }

    update(id: number, value: Partial<OpportunityFaceArtDatesCreate>): Observable<ResponseI<OpportunityFaceArtDates>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/faces/arts/dates/${id}`;
        return this.http.put<ResponseI<OpportunityFaceArtDates>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/faces/arts/dates/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getCustomOpportunitiesFacesArtsAvailability(params: any): Observable<ResponseI<any>> {
        const endpoint = `nucleooh/v2/advertiser/custom/opportunities/faces/availability${BaseUrl.setUriParams(
            params
        )}`;
        return this.http.get<ResponseI<any[]>>(endpoint);
    }

    assignArtToMultipleFaces(body: DistributionCriteriaAddArtsRequest[]): Observable<ResponseI<any>> {
        const endpoint = `nucleooh/v2/advertiser/custom/opportunities/distribution`;
        return this.http.post<ResponseI<any[]>>(endpoint, body);
    }

    replaceArtAssignedToFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequest | DistributionCriteriaAddArtsRequest[]
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/v2/advertiser/custom/opportunities/distribution/${campaignId}`;
        return this.http.put<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    scheduleArtToMultipleFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequest
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/v2/advertiser/custom/opportunities/distribution/${campaignId}`;
        return this.http.post<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, body);
    }

    unassignArtToMultipleFaces(
        campaignId: number,
        body: DistributionCriteriaAddArtsRequest
    ): Observable<ResponseI<DistributionCriteriaAddArtsResponse>> {
        const endpoint = `nucleooh/v2/advertiser/custom/opportunities/distribution/${campaignId}`;
        return this.http.delete<ResponseI<DistributionCriteriaAddArtsResponse>>(endpoint, {
            body,
        });
    }
}
