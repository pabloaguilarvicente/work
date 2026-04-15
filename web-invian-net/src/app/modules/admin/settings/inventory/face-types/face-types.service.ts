import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FaceType } from '@modules/admin/settings/inventory/face-types/face-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FaceTypesService {
    constructor(private http: HttpClient) {}

    /**
     * @deprecated use getAll instead
     */
    getFaceTypes(params?: QueryParams): Observable<ResponseI<(FaceType & Timestamps)[]>> {
        const endpoint = `units/faces/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<(FaceType & Timestamps)[]>> {
        const endpoint = `units/faces/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    get(id: number, params?: QueryParams): Observable<ResponseI<FaceType & Timestamps>> {
        const endpoint = `units/faces/types/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FaceType & Timestamps>>(endpoint);
    }

    create(data: FaceType): Observable<ResponseI<FaceType & Timestamps>> {
        const endpoint = 'units/faces/types';
        return this.http.post<ResponseI<FaceType & Timestamps>>(endpoint, data);
    }

    update(id: number, data: FaceType): Observable<ResponseI<FaceType & Timestamps>> {
        const endpoint = `units/faces/types/${id}`;
        return this.http.put<ResponseI<FaceType & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/faces/types/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
