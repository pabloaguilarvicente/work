/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Popv1Settings } from '@modules/admin/apps/pop_old/settings/general/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GeneralService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<Popv1Settings[]>> {
        const endpoint = `pop${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Popv1Settings[]>>(endpoint);
    }

    update<M = any>(id: number, data: M): Observable<ResponseI<Popv1Settings>> {
        const endpoint = `pop/${id}`;
        return this.http.put<ResponseI<Popv1Settings>>(endpoint, data);
    }
}
