/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class UnitTypesService {
    /* Assignment Events */
    private _onAssignedUnitType: Subject<boolean> = new Subject<boolean>();
    public readonly onAssignedUnitType: Observable<any> = this._onAssignedUnitType.asObservable();

    private _onUnassignedUnitType: Subject<boolean> = new Subject<boolean>();
    public readonly onUnassignedUnitType: Observable<any> = this._onUnassignedUnitType.asObservable();

    constructor(private http: HttpClient) {}

    /* Assignment Events */
    assignedUnitTypeObs(value: boolean): void {
        this._onAssignedUnitType.next(value);
    }
    unassignedUnitTypeObs(value: boolean): void {
        this._onUnassignedUnitType.next(value);
    }

    /* Services */
    getTasksUnitTypes(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/tasks/units/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getTasksUnitType(id: number): Observable<ResponseI> {
        const endpoint = `task/tasks/units/types/${id}`;
        return this.http.get<ResponseI>(endpoint);
    }

    addTasksUnitType(data: any): Observable<ResponseI> {
        const endpoint = 'task/tasks/units/types';
        return this.http.post<ResponseI>(endpoint, data);
    }

    saveTasksUnitType(id: number, data: any): Observable<ResponseI> {
        const endpoint = `task/tasks/units/types/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    deleteTasksUnitType(id: number): Observable<ResponseI> {
        const endpoint = `task/tasks/units/types/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    getUnitTypes(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `task/custom/units/types${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }
}
