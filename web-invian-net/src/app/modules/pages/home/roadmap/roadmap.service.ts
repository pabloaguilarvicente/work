import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { RoadmapItem } from '@modules/pages/home/roadmap/roadmap.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RoadmapService {
    constructor(private http: HttpClient) {}

    getRoadmap(params?: QueryParams): Observable<ResponseI<RoadmapItem[]>> {
        const endpoint = `roadmap${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RoadmapItem[]>>(endpoint);
    }
}
