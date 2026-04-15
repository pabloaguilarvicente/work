/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { BaseUrl } from '@invian/pipes/base-url/base-url.models';
import { FaceCamera } from '@shared/models/camera.model';
import { QueryParams } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { Observable } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CamerasService {
    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Services
    // -----------------------------------------------------------------------------------------------------

    updateCamera(data: any, id: number): Observable<ResponseI> {
        const endpoint = `cameras/${id}`;
        return this.http.put<ResponseI>(endpoint, data);
    }

    getCameras(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `cameras${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    getBrands(params?: QueryParams): Observable<ResponseI> {
        const endpoint = `cameras/brands${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Devices
    // -----------------------------------------------------------------------------------------------------

    getDeviceCamera<T = any>(id: number): Observable<ResponseI<T>> {
        const endpoint = `cameras/devices/${id}`;
        return this.http.get<ResponseI<T>>(endpoint);
    }

    getDeviceCameras<T = any>(params?: QueryParams): Observable<ResponseI<T[]>> {
        const endpoint = `cameras/devices${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<T[]>>(endpoint);
    }

    addDeviceCamera<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'cameras/devices';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    updateDeviceCamera<T = any, M = any>(data: M, id: number): Observable<ResponseI<T>> {
        const endpoint = `cameras/devices/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    deleteDeviceCamera(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `cameras/devices/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Faces
    // -----------------------------------------------------------------------------------------------------

    getCameraByFace(params?: QueryParams): Observable<ResponseI<FaceCamera[]>> {
        const endpoint = `cameras/faces${BaseUrl.setUriParams(params)}`;
        return this.http.get<ResponseI<FaceCamera[]>>(endpoint);
    }

    addCameraByFace<T = any, M = any>(data: M): Observable<ResponseI<T>> {
        const endpoint = 'cameras/faces';
        return this.http.post<ResponseI<T>>(endpoint, data);
    }

    updateCameraFace<T = any, M = any>(data: M, id: number): Observable<ResponseI<T>> {
        const endpoint = `cameras/faces/${id}`;
        return this.http.put<ResponseI<T>>(endpoint, data);
    }

    deleteCameraFace(id: number): Observable<ResponseI<boolean>> {
        const endpoint = `cameras/faces/${id}`;
        return this.http.delete<ResponseI<boolean>>(endpoint);
    }
}
