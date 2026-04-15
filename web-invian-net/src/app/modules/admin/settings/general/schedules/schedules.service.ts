/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { Schedule, ScheduleDay, ScheduleSegment } from '@modules/admin/settings/general/schedules/schedules.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class SchedulesService {
    private onScheduleSave: Subject<Schedule> = new Subject<Schedule>();
    private onSegmentsSave: Subject<ScheduleSegment[]> = new Subject<ScheduleSegment[]>();

    get scheduleSave$(): Observable<Schedule> {
        return this.onScheduleSave.asObservable();
    }

    get segmentsSave$(): Observable<ScheduleSegment[]> {
        return this.onSegmentsSave.asObservable();
    }

    set scheduleSave(schedule: Schedule) {
        this.onScheduleSave.next(schedule);
    }

    set segmentsSave(segments: ScheduleSegment[]) {
        this.onSegmentsSave.next(segments);
    }

    /**
     * constructor
     */
    constructor(private http: HttpClient) {}

    getSchedules(params?: QueryParams): Observable<ResponseI<Schedule[]>> {
        const endpoint = `schedules${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<Schedule[]>>(endpoint);
    }

    getSchedule(id: number): Observable<ResponseI<Schedule>> {
        const endpoint = `schedules/${id}`;
        return this.http.get<ResponseI<Schedule>>(endpoint);
    }

    addSchedule(data: Schedule): Observable<ResponseI<Schedule>> {
        const endpoint = 'schedules';
        return this.http.post<ResponseI<Schedule>>(endpoint, data);
    }

    updateSchedule(id: number, data: Schedule): Observable<ResponseI<Schedule>> {
        const endpoint = `schedules/${id}`;
        return this.http.put<ResponseI<Schedule>>(endpoint, data);
    }

    deleteSchedule(id: number): Observable<ResponseI> {
        const endpoint = `schedules/${id}`;
        return this.http.delete<ResponseI>(endpoint);
    }

    getSchedulesSegments(id: number, params?: QueryParams): Observable<ResponseI<ScheduleDay[]>> {
        const endpoint = `schedules/${id}/days${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ScheduleDay[]>>(endpoint);
    }

    addScheduleSegment<T = any>(id: number, data: T[]): Observable<ResponseI<ScheduleDay>> {
        const endpoint = `schedules/${id}/days`;
        return this.http.post<ResponseI<ScheduleDay>>(endpoint, data);
    }

    getDaysBySchedules(params?: QueryParams): Observable<ResponseI<ScheduleDay[]>> {
        const endpoint = `schedules/days${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<ScheduleDay[]>>(endpoint);
    }
}
