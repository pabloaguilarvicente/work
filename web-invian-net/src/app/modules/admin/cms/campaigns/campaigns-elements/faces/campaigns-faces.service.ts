import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    AddGroupedFacesInput,
    BulkUpdateFacesDistributionType,
    CampaignFace,
    InputAddFaceToCampaign,
} from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CampaignsFacesService {
    private _onCreate: Subject<CampaignFace[]> = new Subject<CampaignFace[]>();
    public get onCreate(): Observable<CampaignFace[]> {
        return this._onCreate;
    }
    public set onCreate(value: CampaignFace[]) {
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

    // Basic HTTP methods for campaigns faces
    getCampaignsUnitsFaces(params?: QueryParams): Observable<PaginatedResponse<CampaignFace[]>> {
        const endpoint = `campaigns/units/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<CampaignFace[]>>(endpoint);
    }

    updateCampaignsUnitsFaces(id: number, distribution_types_id: number): Observable<ResponseI<CampaignFace>> {
        const endpoint = `campaigns/units/faces/${id}`;
        return this.http.put<ResponseI<CampaignFace>>(endpoint, {
            distribution_types_id,
        });
    }

    bulkUpdateCampaignsUnitsFaces(data: BulkUpdateFacesDistributionType): Observable<ResponseI<CampaignFace[]>> {
        const endpoint = 'custom/campaigns/units/faces/distribution/type';
        return this.http.put<ResponseI<CampaignFace[]>>(endpoint, data);
    }

    addCampaignsUnitsFaces(data: InputAddFaceToCampaign): Observable<ResponseI<CampaignFace>> {
        const endpoint = 'campaigns/units/faces';
        return this.http.post<ResponseI<CampaignFace>>(endpoint, data);
    }

    deleteCampaignsUnitsFaces<T>(id: number): Observable<ResponseI<T>> {
        const endpoint = `campaigns/units/faces/${id}`;
        return this.http.delete<ResponseI<T>>(endpoint);
    }

    assignGroupedFaces(data: AddGroupedFacesInput): Observable<ResponseI<boolean>> {
        const endpoint = 'campaigns/units/faces/indeterminates';
        return this.http.post<ResponseI<boolean>>(endpoint, data);
    }
}
