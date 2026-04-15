import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Playlog } from '@modules/admin/apps/smart_player/services/playlogs/playlogs.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PlaylogsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<Playlog[]>> {
        const endpoint = `playlogs${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Playlog[]>>(endpoint);
    }
}
