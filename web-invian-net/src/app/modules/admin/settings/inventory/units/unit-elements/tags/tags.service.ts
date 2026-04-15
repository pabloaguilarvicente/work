import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UnitTag, UnitTagRequest } from '@modules/admin/settings/inventory/units/unit-elements/tags/tags.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitTagsService {
    constructor(private http: HttpClient) {}

    getUnitTags(params?: QueryParams): Observable<ResponseI<UnitTag[]>> {
        const endpoint = `units/tags${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<UnitTag[]>>(endpoint);
    }

    addUnitTag(data: UnitTagRequest): Observable<ResponseI<UnitTag>> {
        const endpoint = 'units/tags';
        return this.http.post<ResponseI<UnitTag>>(endpoint, data);
    }

    updateUnitTag(id: number, data: UnitTagRequest): Observable<ResponseI<UnitTag>> {
        const endpoint = `units/tags/${id}`;
        return this.http.put<ResponseI<UnitTag>>(endpoint, data);
    }

    deleteUnitTag(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/tags/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
