/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { DateRange } from '@invian/pipes/dates/dates.models';
import {
    Application,
    Command,
    ILicence,
    LicenceApplications,
} from '@modules/admin/apps/health/monitoring/monitoring.model';
import { HealthLicence } from '@modules/admin/apps/health/settings/licences/licence.models';
import { QueryParams } from '@shared/models/query-params';
import { PaginatedResponse, ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class HealthUnitsService {
    private _onSetUnitDevice = new Subject<any>();
    public readonly onSetUnitDevice: Observable<any> = this._onSetUnitDevice.asObservable();

    private _onSetWsInfoDevice = new Subject<any>();
    public readonly onSetWsInfoDevice: Observable<any> = this._onSetWsInfoDevice.asObservable();

    private _onTargetPerformanceData = new Subject<any>();
    public readonly onTargetPerformanceData: Observable<any> = this._onTargetPerformanceData.asObservable();

    private _onFilterDates = new Subject<DateRange<Date>>();
    public readonly onFilterDates: Observable<DateRange<Date>> = this._onFilterDates.asObservable();

    private _onRefreshCommands = new Subject<boolean>();
    public readonly onRefreshCommands: Observable<boolean> = this._onRefreshCommands.asObservable();

    private _onRefreshApplications = new Subject<string>();
    public readonly onRefreshApplications: Observable<string> = this._onRefreshApplications.asObservable();

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    setWsInfoDevice(wsInfoDevice: any): void {
        this._onSetWsInfoDevice.next(wsInfoDevice);
    }

    setTargetPerformanceData(targetPerformanceData: any): void {
        this._onTargetPerformanceData.next(targetPerformanceData);
    }

    setRefreshCommands(value: boolean): void {
        this._onRefreshCommands.next(value);
    }

    setUnitDevice(unitDevice: any): void {
        this._onSetUnitDevice.next(unitDevice);
    }

    setFilterDates(value: DateRange<Date>): void {
        this._onFilterDates.next(value);
    }

    setRefreshApplications(type: string): void {
        this._onRefreshApplications.next(type);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    getDevices(params?: QueryParams): Observable<PaginatedResponse<ILicence[]>> {
        const endpoint = `health/licences${BaseUrl.setUriParams(params)}`;
        return this.http.get<PaginatedResponse<ILicence[]>>(endpoint);
    }

    getUnitDevice(device: number, params?: QueryParams): Observable<ResponseI<HealthLicence>> {
        const endpoint = `health/licences/${device}${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<HealthLicence>>(endpoint);
    }

    getApplicationsLicences(params?: QueryParams): Observable<ResponseI<LicenceApplications[]>> {
        const endpoint = `health/licences/applications${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<LicenceApplications[]>>(endpoint);
    }

    getApplicationsList(params?: QueryParams): Observable<Application> {
        const endpoint = `health/applications${BaseUrl.setUriParams(params)}`;
        return this.http.get<Application>(endpoint);
    }

    getCommandsList(params?: QueryParams): Observable<ResponseI<Command[]>> {
        const endpoint = `units/devices/commands${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Command[]>>(endpoint);
    }

    getCommands(): Observable<ResponseI<any>> {
        const endpoint = 'commands';
        return this.http.get<any>(endpoint);
    }

    getViiaHealthPerformance(device: number, params?: QueryParams): Observable<any> {
        const endpoint = `health/custom/licences/${device}/summary${BaseUrl.setUriParams(params)}`;
        return this.http.get<any>(endpoint);
    }

    editTarget(device: any, params?: QueryParams): Observable<any> {
        const endpoint = `health/licences/${device}`;
        return this.http.put<any>(endpoint, params);
    }

    deleteApplication(application: number): any {
        const endpoint = `health/licences/applications/${application}`;
        return this.http.delete(endpoint);
    }

    deleteCommand(command: number): any {
        const endpoint = `units/devices/commands/${command}`;
        return this.http.delete(endpoint);
    }

    addApplication(params?: QueryParams): Observable<ResponseI> {
        const endpoint = 'health/licences/applications';
        return this.http.post<ResponseI>(endpoint, params);
    }

    addCommand(params?: QueryParams): Observable<ResponseI> {
        const endpoint = 'units/devices/commands';
        return this.http.post<ResponseI>(endpoint, params);
    }
}
