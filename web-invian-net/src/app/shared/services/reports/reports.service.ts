/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { ResponseI } from '@shared/models/response.models';
import { QueueProcesses } from '@shared/services/queue-processes/queue-processes.model';
import { CreateReport, Report } from '@shared/services/reports/reports.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ReportsService {
    constructor(private http: HttpClient) {}

    getReports<T, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'reports';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    sendEmail(id: number, body?: any): Observable<ResponseI> {
        const endpoint = `reports/logs/${id}/email`;
        return this.http.post<ResponseI>(endpoint, body);
    }

    createReport(data: Report): Observable<ResponseI<CreateReport>> {
        const endpoint = 'reports';
        return this.http.post<ResponseI<CreateReport>>(endpoint, data);
    }

    createReportV2(data: Report): Observable<ResponseI<QueueProcesses>> {
        const endpoint = 'v2/reports';
        return this.http.post<ResponseI<QueueProcesses>>(endpoint, data);
    }

    createNucleoohReport(data: Report): Observable<ResponseI<CreateReport>> {
        const endpoint = 'nucleooh/advertisers/reports';
        return this.http.post<ResponseI<CreateReport>>(endpoint, data);
    }

    createNucleoohReportV2(data: Report): Observable<ResponseI<any>> {
        const endpoint = 'nucleooh/v2/advertiser/reports';
        return this.http.post<ResponseI<any>>(endpoint, data);
    }
}
