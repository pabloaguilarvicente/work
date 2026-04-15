import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { State, StateRequest } from '@modules/admin/settings/general/states/state.model';
import { QueryParams, Timestamps } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class StatesService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<(State & Timestamps)[]>> {
        const endpoint = `l10n/states${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<(State & Timestamps)[]>>(endpoint);
    }

    get(id: number): Observable<ResponseI<State & Timestamps>> {
        const endpoint = `l10n/states/${id}`;
        return this.http.get<ResponseI<State & Timestamps>>(endpoint);
    }

    create(data: StateRequest): Observable<ResponseI<State & Timestamps>> {
        const endpoint = 'l10n/states';
        return this.http.post<ResponseI<State & Timestamps>>(endpoint, data);
    }

    update(id: number, data: StateRequest): Observable<ResponseI<State & Timestamps>> {
        const endpoint = `l10n/states/${id}`;
        return this.http.put<ResponseI<State & Timestamps>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `l10n/states/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
