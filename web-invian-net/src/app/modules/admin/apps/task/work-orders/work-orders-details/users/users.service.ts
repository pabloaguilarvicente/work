/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { WorkOrderUser } from '@modules/admin/dashboard/incidences/incidence.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class WorkOrdersUsersService {
    /* Assignment Events */
    private _onAssignedUser: Subject<boolean> = new Subject<boolean>();
    public readonly onAssignedUser: Observable<any> = this._onAssignedUser.asObservable();

    private _onUnassignedUser: Subject<boolean> = new Subject<boolean>();
    public readonly onUnassignedUser: Observable<any> = this._onUnassignedUser.asObservable();

    /* Assignment Events */
    assignedUserObs(value: boolean): void {
        this._onAssignedUser.next(value);
    }
    unassignedUserObs(value: boolean): void {
        this._onUnassignedUser.next(value);
    }

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    getUsers(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/workorders/users${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    postUserWorkOrder(data: WorkOrderUser): Observable<ResponseI<WorkOrderUser>> {
        const endpoint = 'task/workorders/users';
        return this.http.post<ResponseI>(endpoint, data);
    }

    putUserWorkOrder(id: number, data: any): Observable<ResponseI<WorkOrderUser>> {
        const endpoint = `task/workorders/users/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteUserWorkOrder(id: number): Observable<ResponseI> {
        const endpoint = `task/workorders/users/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    addGroupUsers(id: number, data: any): Observable<ResponseI> {
        const endpoint = `task/custom/workorders/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }
}
