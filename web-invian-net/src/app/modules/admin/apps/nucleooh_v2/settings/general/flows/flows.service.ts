import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Flows, FlowsRequest } from '@modules/admin/apps/nucleooh_v2/settings/general/flows/flows.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FlowsService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    get(id: number): Observable<ResponseI<Flows>> {
        const endpoint = `nucleooh/v2/flows/${id}`;
        return this.http.get<ResponseI<Flows>>(endpoint);
    }

    getAll(params?: QueryParams): Observable<ResponseI<Flows[]>> {
        const endpoint = `nucleooh/v2/flows${BaseUrl.setUriParams(params)}`;

        return this.http.get<ResponseI<Flows[]>>(endpoint);
    }

    add(data: FlowsRequest): Observable<ResponseI<Flows>> {
        const endpoint = 'nucleooh/v2/flows';
        return this.http.post<ResponseI<Flows>>(endpoint, data);
    }

    update(id: number, data: FlowsRequest): Observable<ResponseI<Flows>> {
        const endpoint = `nucleooh/v2/flows/${id}`;
        return this.http.put<ResponseI<Flows>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `nucleooh/v2/flows/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
