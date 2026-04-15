/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FaceTag } from '@modules/admin/settings/inventory/units/unit-elements/faces/face-tags/face-tags.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FaceTagsService {
    constructor(private http: HttpClient) {}

    getFaceTags(params?: QueryParams): Observable<ResponseI<FaceTag[]>> {
        const endpoint = `units/faces/tags${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FaceTag[]>>(endpoint);
    }

    addFaceTag(data: any): Observable<ResponseI<FaceTag>> {
        const endpoint = 'units/faces/tags';
        return this.http.post<ResponseI<FaceTag>>(endpoint, data);
    }

    deleteFaceTag(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/faces/tags/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
