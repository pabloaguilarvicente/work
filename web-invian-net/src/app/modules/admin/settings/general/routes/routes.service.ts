/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import {
    AddRouteFaceInput,
    AddRouteUnitInput,
    RouteFace,
    Routes,
    RouteUnit,
} from '@modules/admin/settings/general/routes/routes.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RoutesService {
    private _onChangueView: Subject<'faces' | 'units'> = new Subject<'faces' | 'units'>();
    public readonly onChangueView: Observable<'faces' | 'units'> = this._onChangueView.asObservable();

    /* Assignment Events */
    private _onAssignedFace: Subject<boolean> = new Subject<boolean>();
    public readonly onAssignedFace: Observable<boolean> = this._onAssignedFace.asObservable();

    constructor(private http: HttpClient) {}

    /* Assignment Events */
    onChangueMapView(value: 'faces' | 'units'): void {
        this._onChangueView.next(value);
    }

    /* Assignment Events */
    assignedFaceObs(value: boolean): void {
        this._onAssignedFace.next(value);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Routes
    // -----------------------------------------------------------------------------------------------------

    getRoutes(params?: QueryParams): Observable<ResponseI<Routes[]>> {
        const endpoint = `routes${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Routes[]>>(endpoint);
    }

    getRoute(id: number): Observable<ResponseI<Routes>> {
        const endpoint = `routes/${id}`;
        return this.http.get<ResponseI<Routes>>(endpoint);
    }

    addRoute(data: Routes): Observable<ResponseI<Routes>> {
        const endpoint = 'routes';
        return this.http.post<ResponseI<Routes>>(endpoint, data);
    }

    updateRoute<T>(data: T, id: number): Observable<ResponseI<Routes>> {
        const endpoint = `routes/${id}`;
        return this.http.put<ResponseI<Routes>>(endpoint, data);
    }

    deleteRoute(id: number): Observable<ResponseI> {
        const endpoint = `routes/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Routes Units
    // -----------------------------------------------------------------------------------------------------

    getRoutesUnits(params?: QueryParams): Observable<ResponseI<RouteUnit[]>> {
        const endpoint = `routes/units${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RouteUnit[]>>(endpoint);
    }

    addUnitRoute(unitRoute: AddRouteUnitInput): Observable<ResponseI> {
        const endpoint = 'routes/units';
        return this.http.post<ResponseI>(endpoint, unitRoute);
    }

    updateUnitPosition(id: number, data: Partial<RouteUnit>): Observable<ResponseI<RouteUnit>> {
        const endpoint = `routes/units/${id}`;
        return this.http.put<ResponseI<RouteUnit>>(endpoint, data);
    }

    deleteUnitRoute(id: number): Observable<ResponseI> {
        const endpoint = `routes/units/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Routes Faces
    // -----------------------------------------------------------------------------------------------------

    getRoutesFaces(params?: QueryParams): Observable<ResponseI<RouteFace[]>> {
        const endpoint = `routes/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<RouteFace[]>>(endpoint);
    }

    addRouteFace(route: number, faces: number[]): Observable<ResponseI> {
        const endpoint = 'routes/faces';
        return this.http.post<ResponseI>(endpoint, { routes_id: route, faces: faces, deprecated: false });
    }

    addFaceRoute(faceRoute: AddRouteFaceInput): Observable<ResponseI> {
        faceRoute['deprecated'] = false;
        const endpoint = 'routes/faces';
        return this.http.post<ResponseI>(endpoint, faceRoute);
    }

    updateFacePosition(id: number, data: Partial<RouteFace>): Observable<ResponseI<RouteFace>> {
        const endpoint = `routes/faces/${id}`;
        return this.http.put<ResponseI<RouteFace>>(endpoint, data);
    }

    deleteFaceRoute(id: number): Observable<ResponseI> {
        const endpoint = `routes/faces/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Custom
    // -----------------------------------------------------------------------------------------------------

    getRoutesUnitsGrouped(params?: QueryParams): Observable<ResponseI<any>> {
        const endpoint = `custom/routes/units/grouped${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<any>>(endpoint);
    }
}
