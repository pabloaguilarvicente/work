import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { SimpleModel } from '@shared/models/simple.model';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TaskCategoriesService {
    constructor(private _http: HttpClient) {}

    getTaskCategories(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/categories/tasks${BaseUrl.setUriParams(params)}`;
        return this._http.get<ResponseI>(endpoint);
    }

    getTaskCategory(id: number): Observable<ResponseI> {
        const endpoint = `task/categories/tasks/${id}`;
        return this._http.get<ResponseI>(endpoint);
    }

    addTaskCategory(data: SimpleModel): Observable<ResponseI> {
        const endpoint = 'task/categories/tasks';
        return this._http.post<ResponseI>(endpoint, data);
    }

    editTaskCategory(id: number, data: SimpleModel): Observable<ResponseI> {
        const endpoint = `task/categories/tasks/${id}`;
        return this._http.put<ResponseI>(endpoint, data);
    }

    deleteTaskCategory(id: number): Observable<ResponseI> {
        const endpoint = `task/categories/tasks/${id}`;
        return this._http.delete<ResponseI>(endpoint);
    }
}
