/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    BulkUpdateOpportunityFacesDistributionType,
    CreateByGroupOpportunityFace,
    CreateOpportunityFace,
    OpportunityFace,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/faces/opportunities-faces.model';
import { GroupedFaces } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunitiesFacesService {
    private _onCreate: Subject<OpportunityFace[]> = new Subject<OpportunityFace[]>();
    public get onCreate(): Observable<OpportunityFace[]> {
        return this._onCreate;
    }
    public set onCreate(value: OpportunityFace[]) {
        this._onCreate.next(value);
    }

    private _onDelete: Subject<number[]> = new Subject<number[]>();
    public get onDelete(): Observable<number[]> {
        return this._onDelete;
    }

    public set onDelete(value: number[]) {
        this._onDelete.next(value);
    }

    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<PaginatedResponse<OpportunityFace[]>> {
        const endpoint = `nucleooh/v2/opportunities/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<OpportunityFace[]>>(endpoint);
    }

    create(value: CreateOpportunityFace[]): Observable<ResponseI<OpportunityFace>> {
        const endpoint = 'nucleooh/v2/opportunities/faces';
        return this.http.post<ResponseI<OpportunityFace>>(endpoint, value);
    }

    update(id: number, value: Partial<CreateOpportunityFace>): Observable<ResponseI<OpportunityFace>> {
        const endpoint = `nucleooh/v2/opportunities/faces/${id}`;
        return this.http.put<ResponseI<OpportunityFace>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/opportunities/faces/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getGrouped(params?: QueryParams): Observable<PaginatedResponse<GroupedFaces[]>> {
        const endpoint = `nucleooh/v2/units/faces/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<GroupedFaces[]>>(endpoint);
    }

    createByGroup(value: CreateByGroupOpportunityFace): Observable<ResponseI<any>> {
        const endpoint = 'nucleooh/v2/opportunities/faces/indeterminates';
        return this.http.post<ResponseI<any>>(endpoint, value);
    }

    bulkUpdateCampaignsUnitsFaces(
        data: BulkUpdateOpportunityFacesDistributionType
    ): Observable<ResponseI<OpportunityFace[]>> {
        const endpoint = 'nucleooh/v2/custom/opportunities/faces/distribution/type';
        return this.http.put<ResponseI<OpportunityFace[]>>(endpoint, data);
    }
}
