/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from '@environment';
import { FilesUploaded, FormDataUpload } from '@invian/services/uploading-list/uploading-list.model';
import { ResponseI } from '@shared/models/response.models';
import { Observable, Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class InvianUploadingService {
    private uploadFiles: Subject<FormDataUpload> = new Subject<FormDataUpload>();
    private uploadFinished: Subject<FilesUploaded> = new Subject<FilesUploaded>();
    private forceFinishFlag: Subject<void> = new Subject<void>();

    /**
     * Constructor
     */
    constructor(private http: HttpClient) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Accessors
    // -----------------------------------------------------------------------------------------------------

    get uploadFiles$(): Observable<FormDataUpload> {
        return this.uploadFiles.asObservable();
    }

    set uploadFilesNext(uploadFiles: FormDataUpload) {
        this.uploadFiles.next(uploadFiles);
    }

    get uploadFinished$(): Observable<FilesUploaded> {
        return this.uploadFinished.asObservable();
    }

    set uploadFinishedNext(uploadFinished: FilesUploaded) {
        this.uploadFinished.next(uploadFinished);
    }

    forceFinish() {
        this.forceFinishFlag.next();
    }

    get forceFinishFlag$(): Observable<void> {
        return this.forceFinishFlag.asObservable();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Uploads a file to the server using the specified route and FormData.
     */
    upload<T>(route: string, formData: FormData): Observable<ResponseI<T>> {
        const endpoint = `${environment.uploadsUrl}${route}`;
        return this.http.post<ResponseI<T>>(endpoint, formData);
    }

    /**
     * Uploads a file to the server using the specified route and data.
     */
    create<T, M = any>(route: string, data: M): Observable<ResponseI<T>> {
        const endpoint = route;
        return this.http.post<ResponseI<T>>(endpoint, data);
    }
}
