/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';
import { Configuration, ScreenLicence, ScreenLicenceRequest } from './licence.model';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    assign(data: ScreenLicenceRequest): Observable<ResponseI<ScreenLicence>> {
        const endpoint = 'screen/licences';
        return this.http.post<ResponseI<ScreenLicence>>(endpoint, data);
    }

    unassign(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `screen/licences/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    editLicence<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `screen/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    getConfigurations(params?: QueryParams): Observable<ResponseI<Configuration[]>> {
        const endpoint = `screen/configurations${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Configuration[]>>(endpoint);
    }
}
