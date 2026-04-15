import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FaceGroupingTypeInput, GroupedFaces } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { Face, FaceConfigurationSummary } from '@modules/admin/settings/inventory/faces/face.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { UploadFile } from '@shared/models/upload-file.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitFacesService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getUnitFaces(params?: QueryParams): Observable<PaginatedResponse<Face[]>> {
        const endpoint = `units/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<Face[]>>(endpoint);
    }

    getUnitFace(id: number, params?: QueryParams): Observable<ResponseI<Face>> {
        const endpoint = `units/faces/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Face>>(endpoint);
    }

    addUnitFace(data: Partial<Face>): Observable<ResponseI<Face>> {
        const endpoint = 'units/faces';
        return this.http.post<ResponseI<Face>>(endpoint, data);
    }

    updateUnitFace(id: number, data: Partial<Face>): Observable<ResponseI<Face>> {
        const endpoint = `units/faces/${id}`;
        return this.http.put<ResponseI<Face>>(endpoint, data);
    }

    deleteUnitFace(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/faces/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    uploadImage(data: FormData): Observable<ResponseI<UploadFile>> {
        const endpoint = environment.uploadsUrl + '/clients/faces';
        return this.http.post<ResponseI<UploadFile>>(endpoint, data);
    }

    // Basic HTTP methods for grouped faces
    getGroupedFaces(params?: FaceGroupingTypeInput): Observable<ResponseI<GroupedFaces[]>> {
        const endpoint = `units/faces/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<GroupedFaces[]>>(endpoint);
    }

    getGroupedFacesNucleooh(params?: FaceGroupingTypeInput): Observable<ResponseI<GroupedFaces[]>> {
        const endpoint = `nucleooh/units/faces/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<GroupedFaces[]>>(endpoint);
    }

    getConfigurationSummary(params?: QueryParams): Observable<ResponseI<FaceConfigurationSummary>> {
        const endpoint = `units/faces/configurations/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FaceConfigurationSummary>>(endpoint);
    }
}
