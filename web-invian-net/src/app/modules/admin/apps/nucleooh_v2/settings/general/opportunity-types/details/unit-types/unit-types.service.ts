/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class OpportunityTypesUnitTypesService {
    public update = {
        unassigned: new Subject<void>(),
        assigned: new Subject<void>(),
    };

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `nucleooh/v2/opportunity_types/unit_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    create(data: any): Observable<ResponseI> {
        const endpoint = 'nucleooh/v2/opportunity_types/unit_types';
        return this.http.post<ResponseI>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI> {
        const endpoint = `nucleooh/v2/opportunity_types/unit_types/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }
}
