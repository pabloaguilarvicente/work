import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Activity } from '@modules/admin/apps/task/settings/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ActivitiesService {
    constructor(private _http: HttpClient) {}

    getActivities(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/activities${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getActivity(id: number): Observable<ResponseI> {
        const endpoint = `task/activities/${id}`;
        return this._http.get<ResponseI>(endpoint);
    }

    addActivity(data: Activity): Observable<ResponseI> {
        const endpoint = 'task/activities';
        return this._http.post<ResponseI>(endpoint, data);
    }

    editActivity(id: number, data: Activity): Observable<ResponseI> {
        const endpoint = `task/activities/${id}`;
        return this._http.put<ResponseI>(endpoint, data);
    }

    deleteActivity(id: number): Observable<ResponseI> {
        const endpoint = `task/activities/${id}`;
        return this._http.delete<ResponseI>(endpoint);
    }
}
