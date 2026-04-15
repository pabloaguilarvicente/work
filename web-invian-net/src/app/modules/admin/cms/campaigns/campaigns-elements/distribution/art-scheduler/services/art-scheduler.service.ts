import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    ArtSchedule,
    ArtSchedulerPayload,
} from '@modules/admin/cms/campaigns/campaigns-elements/distribution/art-scheduler/art-scheduler.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtSchedulerAPIService {
    constructor(private http: HttpClient) {}

    get(params?: QueryParams): Observable<ResponseI<ArtSchedule[]>> {
        const endpoint = `campaigns/units/faces/arts/dates/schedules${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ArtSchedule[]>>(endpoint);
    }

    create(data: ArtSchedulerPayload | ArtSchedulerPayload[]): Observable<ResponseI<ArtSchedule>> {
        const endpoint = 'campaigns/units/faces/arts/dates/schedules';
        return this.http.post<ResponseI<ArtSchedule>>(endpoint, data);
    }

    update(id: number, data: Partial<ArtSchedulerPayload>): Observable<ResponseI<ArtSchedule>> {
        const endpoint = `campaigns/units/faces/arts/dates/schedules/${id}`;
        return this.http.put<ResponseI<ArtSchedule>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `campaigns/units/faces/arts/dates/schedules/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
