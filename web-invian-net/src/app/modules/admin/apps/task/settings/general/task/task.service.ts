import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { TaskActivity, Tasks } from '@modules/admin/apps/task/settings/general/general.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class TaskService {
    private taskNameObservable = new Subject<string>();
    private taskIdObservable = new Subject<number>();

    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    getTaskName(): Observable<string> {
        return this.taskNameObservable.asObservable();
    }
    setTaskName(name: string): void {
        this.taskNameObservable.next(name);
    }

    getTaskId(): Observable<number> {
        return this.taskIdObservable.asObservable();
    }
    setTaskId(id: number): void {
        this.taskIdObservable.next(id);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getTasks(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/tasks${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getTask(id: number): Observable<ResponseI> {
        const endpoint = `task/tasks/${id}`;
        return this.http.get<ResponseI>(endpoint);
    }

    addTask(data: Tasks): Observable<ResponseI> {
        const endpoint = 'task/tasks';
        return this.http.post<ResponseI>(endpoint, data);
    }

    editTask(id: number, data: Tasks): Observable<ResponseI> {
        const endpoint = `task/tasks/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteTask(id: number): Observable<ResponseI> {
        const endpoint = `task/tasks/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    getTasksActivities(params?: QueryParams): Observable<ResponseI<TaskActivity[]>> {
        const endpoint = `task/custom/tasks/activities/unit_types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<TaskActivity[]>>(endpoint);
    }
}
