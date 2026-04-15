import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    UnitRestriction,
    UnitRestrictionRequest,
} from '@modules/admin/settings/inventory/units/unit-elements/restrictions/restrictions.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitRestrictionsService {
    constructor(private http: HttpClient) {}

    getUnitRestrictions(params?: QueryParams): Observable<ResponseI<UnitRestriction[]>> {
        const endpoint = `units/restrictions${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<UnitRestriction[]>>(endpoint);
    }

    addUnitRestriction(data: UnitRestrictionRequest): Observable<ResponseI<UnitRestriction>> {
        const endpoint = 'units/restrictions';
        return this.http.post<ResponseI<UnitRestriction>>(endpoint, data);
    }

    updateUnitRestriction(id: number, data: UnitRestrictionRequest): Observable<ResponseI<UnitRestriction>> {
        const endpoint = `units/restrictions/${id}`;
        return this.http.put<ResponseI<UnitRestriction>>(endpoint, data);
    }

    deleteUnitRestriction(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `units/restrictions/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
