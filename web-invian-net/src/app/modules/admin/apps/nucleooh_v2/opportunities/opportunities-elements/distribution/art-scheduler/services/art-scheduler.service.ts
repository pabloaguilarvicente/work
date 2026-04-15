import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    OpportunityArtSchedule,
    OpportunityArtSchedulerPayload,
} from '@modules/admin/apps/nucleooh_v2/opportunities/opportunities-elements/distribution/art-scheduler/art-scheduler.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ArtSchedulerAPIService {
    private readonly baseUrl = 'nucleooh/v2/opportunities/faces/arts/dates/schedules';

    constructor(private http: HttpClient) {}

    get(params?: QueryParams): Observable<ResponseI<OpportunityArtSchedule[]>> {
        const endpoint = `${this.baseUrl}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<OpportunityArtSchedule[]>>(endpoint);
    }

    create(
        data: OpportunityArtSchedulerPayload | OpportunityArtSchedulerPayload[]
    ): Observable<ResponseI<OpportunityArtSchedule>> {
        const endpoint = `${this.baseUrl}`;
        return this.http.post<ResponseI<OpportunityArtSchedule>>(endpoint, data);
    }

    update(id: number, data: Partial<OpportunityArtSchedulerPayload>): Observable<ResponseI<OpportunityArtSchedule>> {
        const endpoint = `${this.baseUrl}/${id}`;
        return this.http.put<ResponseI<OpportunityArtSchedule>>(endpoint, data);
    }

    delete(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `${this.baseUrl}/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
