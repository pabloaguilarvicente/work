/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { LiveLicence, LiveLicenceRequest } from '@modules/admin/apps/live/settings/licences/licences.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class LicencesService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    assign(data: LiveLicenceRequest): Observable<ResponseI<LiveLicence>> {
        const endpoint = 'live/licences';
        return this.http.post<ResponseI<LiveLicence>>(endpoint, data);
    }

    unassign<T>(id: number): Observable<ResponseI<T>> {
        const endpoint = `live/licences/${id}`;
        return this.http.delete<ResponseI<T>>(endpoint);
    }

    editLicence<T, M = any>(id: number, data: M): Observable<ResponseI<T>> {
        const endpoint = `live/licences/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    generateReport<T, M = any>(data?: M): Observable<ResponseI<T>> {
        const endpoint = 'live/reports';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    getLicences(params?: QueryParams): Observable<ResponseI<LiveLicence[]>> {
        const endpoint = `live/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LiveLicence[]>>(endpoint);
    }
}
