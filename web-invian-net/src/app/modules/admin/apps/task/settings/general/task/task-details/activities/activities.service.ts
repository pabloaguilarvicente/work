/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { TasksActivity } from '@modules/admin/apps/task/settings/general/task/task-details/activities/activities.model';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class ActivitiesService {
    /* Assignment Events */
    private _onAssignedActivity: Subject<boolean> = new Subject<boolean>();
    public readonly onAssignedActivity: Observable<any> = this._onAssignedActivity.asObservable();

    private _onUnassignedActivity: Subject<boolean> = new Subject<boolean>();
    public readonly onUnassignedActivity: Observable<any> = this._onUnassignedActivity.asObservable();

    constructor(private http: HttpClient) {}

    /* Assignment Events */
    assignedActivityObs(value: boolean): void {
        this._onAssignedActivity.next(value);
    }
    unassignedActivityObs(value: boolean): void {
        this._onUnassignedActivity.next(value);
    }

    /* Services */
    getTasksActivities(params?: QueryParams): Observable<PaginatedResponse<TasksActivity[]>> {
        const endpoint = `task/tasks/activities${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<TasksActivity[]>>(endpoint);
    }

    getTasksActivity(id: number): Observable<ResponseI<TasksActivity>> {
        const endpoint = `task/tasks/activities/${id}`;
        return this.http.get<ResponseI<TasksActivity>>(endpoint);
    }

    addTasksActivity(data: any): Observable<ResponseI<TasksActivity>> {
        const endpoint = 'task/tasks/activities';
        return this.http.post<ResponseI<TasksActivity>>(endpoint, data);
    }

    saveTasksActivity(id: number, data: Partial<TasksActivity>): Observable<ResponseI<TasksActivity>> {
        const endpoint = `task/tasks/activities/${id}`;
        return this.http.put<ResponseI<TasksActivity>>(endpoint, data);
    }

    deleteTasksActivity(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `task/tasks/activities/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
