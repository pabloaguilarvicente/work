/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { PopWORequest } from '@modules/admin/apps/pop/work-orders/work-orders-creation/work-orders-creation.model';
import { FaceGroupingType } from '@modules/admin/cms/campaigns/campaigns-elements/faces/faces.model';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class PopWOCreationService {
    constructor(private http: HttpClient) {}

    private _loading = new Subject<boolean>();

    get loading$(): Observable<boolean> {
        return this._loading.asObservable();
    }

    set loading(data: boolean) {
        this._loading.next(data);
    }

    private _selectedGroupType = new Subject<FaceGroupingType>();

    get selectedGroupType$(): Observable<FaceGroupingType> {
        return this._selectedGroupType.asObservable();
    }

    set selectedGroupType(data: FaceGroupingType) {
        this._selectedGroupType.next(data);
    }

    private _workOrderValues = new Subject<any[]>();

    get workOrderValues$(): Observable<any[]> {
        return this._workOrderValues.asObservable();
    }

    set workOrderValues(data: any[]) {
        this._workOrderValues.next(data);
    }

    create<T = any>(data: PopWORequest): Observable<ResponseI<T>> {
        const endpoint = 'pop/v2/custom/workorders';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
