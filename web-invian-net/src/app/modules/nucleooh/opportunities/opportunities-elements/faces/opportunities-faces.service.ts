/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { GroupedFaces } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { IFace } from '@modules/admin/settings/inventory/faces/face.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';
import { CreateByGroupOpportunityFace, CreateOpportunityFace, OpportunityFace } from './opportunities-faces.model';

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
        const endpoint = `nucleooh/v2/advertiser/opportunities/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<OpportunityFace[]>>(endpoint);
    }

    create(value: CreateOpportunityFace[]): Observable<ResponseI<OpportunityFace[]>> {
        const endpoint = 'nucleooh/v2/advertiser/opportunities/faces';
        return this.http.post<ResponseI<OpportunityFace[]>>(endpoint, value);
    }

    update(id: number, value: Partial<CreateOpportunityFace>): Observable<ResponseI<OpportunityFace>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/faces/${id}`;
        return this.http.put<ResponseI<OpportunityFace>>(endpoint, value);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/advertiser/opportunities/faces/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getGrouped(params?: QueryParams): Observable<PaginatedResponse<GroupedFaces[]>> {
        const endpoint = `nucleooh/v2/advertiser/units/faces/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<GroupedFaces[]>>(endpoint);
    }

    createByGroup(value: CreateByGroupOpportunityFace): Observable<ResponseI<any>> {
        const endpoint = 'nucleooh/v2/advertiser/units/faces/indeterminates';
        return this.http.post<ResponseI<any>>(endpoint, value);
    }

    getUnassigned(params?: QueryParams): Observable<PaginatedResponse<IFace[]>> {
        const endpoint = `nucleooh/v2/advertiser/units/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<IFace[]>>(endpoint);
    }

    getUnassignedAvailability(params?: QueryParams): Observable<PaginatedResponse<IFace[]>> {
        const endpoint = `nucleooh/v2/advertiser/units/faces/availability${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<IFace[]>>(endpoint);
    }

    getConfigurationSummary(params?: QueryParams): Observable<PaginatedResponse<any>> {
        const endpoint = `nucleooh/v2/advertiser/units/faces/configurations_summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<any>>(endpoint);
    }
}
