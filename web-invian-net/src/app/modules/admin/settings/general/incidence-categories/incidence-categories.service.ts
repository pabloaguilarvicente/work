import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { IncidenceCategory } from '@modules/admin/settings/general/incidence-categories/incidence-categories.model';
import { Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class IncidenceCategoriesService {
    constructor(private _http: HttpClient) {}

    get(id: number): Observable<ResponseI<IncidenceCategory & Timestamps>> {
        const endpoint = `incidences/categories/${id}`;
        return this._http.get<ResponseI<IncidenceCategory & Timestamps>>(endpoint);
    }

    create(data: Partial<IncidenceCategory>): Observable<ResponseI<IncidenceCategory & Timestamps>> {
        const endpoint = 'incidences/categories';
        return this._http.post<ResponseI<IncidenceCategory & Timestamps>>(endpoint, data);
    }

    update(id: number, data: Partial<IncidenceCategory>): Observable<ResponseI<IncidenceCategory & Timestamps>> {
        const endpoint = `incidences/categories/${id}`;
        return this._http.put<ResponseI<IncidenceCategory & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `incidences/categories/${id}`;
        return this._http.delete<ResponseI<boolean>>(endpoint);
    }
}
