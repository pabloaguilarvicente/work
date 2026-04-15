/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ReportsLogsService {
    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getReportsLogs(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `reports/logs${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getReportLog(id: number, params?: QueryParams): Observable<ResponseI> {
        const endpoint = `reports/logs/${id}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    editReportLog(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `reports/logs/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    sendEmail(id: number, data?: any): Observable<ResponseI> {
        const endpoint = `reports/logs/${id}/email`;
        return this.http.post<ResponseI>(endpoint, data);
    }

    getReportsLogsDownloads(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `repoohrt/reports/downloads${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
