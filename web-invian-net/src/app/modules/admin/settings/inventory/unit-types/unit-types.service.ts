import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { UnitType } from '@modules/admin/settings/inventory/unit-types/unit-types.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitTypesService {
    constructor(private http: HttpClient) {}

    /**
     * @deprecated use getAll instead
     */
    getUnitTypes(params?: QueryParams): Observable<ResponseI<(UnitType & Timestamps)[]>> {
        const endpoint = `units/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(UnitType & Timestamps)[]>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<(UnitType & Timestamps)[]>> {
        const endpoint = `units/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(UnitType & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<UnitType & Timestamps>> {
        const endpoint = `units/types/${id}`;
        return this.http.get<ResponseI<UnitType & Timestamps>>(endpoint);
    }

    create(data: UnitType): Observable<ResponseI<UnitType & Timestamps>> {
        const endpoint = 'units/types';
        return this.http.post<ResponseI<UnitType & Timestamps>>(endpoint, data);
    }

    update(id: number, data: UnitType): Observable<ResponseI<UnitType & Timestamps>> {
        const endpoint = `units/types/${id}`;
        return this.http.put<ResponseI<UnitType & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/types/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    getNucleoohAll(params?: QueryParams): Observable<ResponseI<(UnitType & Timestamps)[]>> {
        const endpoint = `nucleooh/v2/advertiser/units/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(UnitType & Timestamps)[]>>(endpoint);
    }
}
