/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { SmartPlayerSettings } from '@modules/admin/apps/smart_player/settings/general/general/general.model';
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

    getAll(params?: QueryParams): Observable<ResponseI<SmartPlayerSettings[]>> {
        const endpoint = `smart_player${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<SmartPlayerSettings[]>>(endpoint);
    }

    update<M = any>(id: number, data: M): Observable<ResponseI<SmartPlayerSettings>> {
        const endpoint = `smart_player/${id}`;
        return this.http.put<ResponseI<SmartPlayerSettings>>(endpoint, data);
    }
}
