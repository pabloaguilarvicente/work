/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { WorkOrdersActivity } from '@modules/admin/apps/task/work-orders/work-orders-details/activities/activities.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersActivitiesService {
    /* Assignment Events */
    private _onAssignedActivity: Subject<boolean> = new Subject<boolean>();
    public readonly onAssignedActivity: Observable<any> = this._onAssignedActivity.asObservable();

    private _onUnassignedActivity: Subject<boolean> = new Subject<boolean>();
    public readonly onUnassignedActivity: Observable<any> = this._onUnassignedActivity.asObservable();

    /* Assignment Events */
    assignedActivityObs(value: boolean): void {
        this._onAssignedActivity.next(value);
    }
    unassignedActivityObs(value: boolean): void {
        this._onUnassignedActivity.next(value);
    }

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getActivities(params?: QueryParams): Observable<ResponseI<WorkOrdersActivity[]>> {
        const endpoint = `task/workorders/activities${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<WorkOrdersActivity[]>>(endpoint);
    }

    assignWorkOrderActivity(activity?: any): Observable<ResponseI<WorkOrdersActivity>> {
        const endpoint = 'task/workorders/activities';
        return this.http.post<ResponseI<WorkOrdersActivity>>(endpoint, activity);
    }

    unassignWorkOrderActivity(id?: number): Observable<ResponseI<WorkOrdersActivity>> {
        const endpoint = `task/workorders/activities/${id}`;
        return this.http.delete<ResponseI<WorkOrdersActivity>>(endpoint);
    }
}
