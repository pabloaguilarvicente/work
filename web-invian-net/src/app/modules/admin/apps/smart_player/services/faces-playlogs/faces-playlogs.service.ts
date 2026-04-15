import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FacePlaylog } from '@modules/admin/apps/smart_player/services/faces-playlogs/faces-playlogs.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class FacesPlaylogsService {
    constructor(private http: HttpClient) {}

    getAll(params?: QueryParams): Observable<ResponseI<FacePlaylog[]>> {
        const endpoint = `playlogs/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FacePlaylog[]>>(endpoint);
    }
}
