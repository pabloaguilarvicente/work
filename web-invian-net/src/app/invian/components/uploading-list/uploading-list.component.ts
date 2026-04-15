/* eslint-disable @typescript-eslint/no-explicit-any */
import { animate, state, style, transition, trigger } from '@angular/animations';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Router, RouterModule } from '@angular/router';
import { fuseAnimations } from '@fuse/animations';
import { FileTypes, Files } from '@invian/components/media-files/media-files.models';
import { InvianFileDecorationPipe } from '@invian/pipes/file-decoration/file-decoration.pipe';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { FileUpload, ProcessStatus } from '@invian/services/uploading-list/uploading-list.model';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import { TranslateModule } from '@ngx-translate/core';
import { ResponseI } from '@shared/models/response.models';
import { cloneDeep, set } from 'lodash-es';
import { Observable, Subject, catchError, concatMap, from, of, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-uploading-list',
    templateUrl: './uploading-list.component.html',
    animations: [
        fuseAnimations,
        trigger('showAnimation', [
            state('void', style({ opacity: 0, transform: 'translateY(100%)' })),
            state('*', style({ opacity: 1, transform: 'translateY(0)' })),
            transition('void => *', animate('300ms ease-out')),
            transition('* => void', animate('300ms ease-in')),
        ]),
        trigger('rotationAnimation', [
            state('true', style({ transform: 'rotate(0)' })),
            state('false', style({ transform: 'rotate(180deg)' })),
            transition('true <=> false', animate('300ms ease-in-out')),
        ]),
        trigger('heightAnimation', [
            state('void', style({ opacity: 0, 'max-height': '0px' })),
            state('*', style({ opacity: 1, 'max-height': '512px' })),
            transition('void => *', animate('300ms ease-out')),
            transition('* => void', animate('300ms ease-in')),
        ]),
    ],
    imports: [
        MatIconModule,
        MatButtonModule,
        MatProgressSpinnerModule,
        TranslateModule,
        RouterModule,
        InvianFileDecorationPipe,
    ],
})
export class InvianUploadingListComponent implements OnInit, OnDestroy {
    private requestToSend = new Map<number, Observable<any>>();
    private urlFileUploadingMap: Map<string, FileUpload[]> = new Map<string, FileUpload[]>();
    private timeOut?: ReturnType<typeof setTimeout>;
    private metaMap: Map<number, any> = new Map<number, any>();
    private onDestroy = new Subject<void>();

    public completed = false;
    public totalFilesUploading: FileUpload[] = [];
    public isHide = false;
    public opened = false;
    public fileTypes: typeof FileTypes = FileTypes;

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private invianUploadingService: InvianUploadingService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit(): void {
        this.invianUploadingService.uploadFiles$.pipe(takeUntil(this.onDestroy)).subscribe((uploadFiles) => {
            if (!uploadFiles) return;

            // Reinitialize the component's variables
            this.opened = true;
            this.completed = false;

            if (this.timeOut) {
                clearTimeout(this.timeOut);
            }

            // Check if the route starts with a slash
            if (!uploadFiles.route.startsWith('/')) {
                uploadFiles.route = `/${uploadFiles.route}`;
            }

            // Get the route that triggered the upload
            const triggerRoute = uploadFiles.listenerRoute ?? this.router.routerState.snapshot.url;

            // Get all the files that are currently uploading

            uploadFiles.formData.forEach((form) => {
                if (form.get('file') === null) return;
                const file = form.get('file') as File;

                const fileUpload: FileUpload = {
                    id: this.totalFilesUploading.length,
                    lastModified: file.lastModified,
                    name: file.name,
                    webkitRelativePath: file.webkitRelativePath,
                    type: Files.getType(file.name),
                    status: ProcessStatus.PENDING,
                    triggerRoute: triggerRoute,
                    meta: uploadFiles.meta,
                };

                if (uploadFiles.meta) {
                    this.metaMap.set(fileUpload.id, uploadFiles.meta);
                }

                // Check if the route is already in the map, if it is, then add the file to the array
                const currentFilesUpload = this.urlFileUploadingMap.get(triggerRoute) ?? [];
                currentFilesUpload.push(fileUpload);
                this.urlFileUploadingMap.set(triggerRoute, currentFilesUpload);

                this.requestToSend.set(
                    this.totalFilesUploading.length,
                    this.invianUploadingService.upload(uploadFiles.route, form)
                );
                this.totalFilesUploading.push(fileUpload);
            });

            uploadFiles.data?.forEach((data) => {
                const fileUpload: FileUpload = {
                    id: this.totalFilesUploading.length,
                    lastModified: new Date().getTime(),
                    name: data.name,
                    webkitRelativePath: null,
                    type: null,
                    status: ProcessStatus.PENDING,
                    triggerRoute: triggerRoute,
                    meta: uploadFiles.meta,
                };

                if (uploadFiles.meta) {
                    this.metaMap.set(fileUpload.id, uploadFiles.meta);
                }

                // Check if the route is already in the map, if it is, then add the file to the array
                const currentFilesUpload = this.urlFileUploadingMap.get(triggerRoute) ?? [];
                currentFilesUpload.push(fileUpload);
                this.urlFileUploadingMap.set(triggerRoute, currentFilesUpload);

                this.requestToSend.set(
                    this.totalFilesUploading.length,
                    this.invianUploadingService.create(uploadFiles.route, data)
                );
                this.totalFilesUploading.push(fileUpload);
            });

            this.uploadForms(cloneDeep(this.requestToSend), uploadFiles.notifyAfterEachObservable ?? false);
            this.requestToSend.clear();
        });

        this.invianUploadingService.forceFinishFlag$.subscribe(() => {
            this.closeUploadingList();
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private uploadForms(observablesMap: Map<number, Observable<any>>, notifyAfterEachObservable: boolean): void {
        const keys = Array.from(observablesMap.keys());
        const observables = Array.from(observablesMap.values());

        let index = 0;
        from(observables)
            .pipe(
                concatMap((observable) => {
                    return observable.pipe(
                        catchError((error: HttpErrorResponse) => {
                            this.invianMessages.error(error.error?.message || error.message);
                            this.handleStatus(keys[index], ProcessStatus.ERROR, notifyAfterEachObservable, error.error);
                            index++;
                            return of(null);
                        })
                    );
                })
            )
            .subscribe({
                next: (response) => {
                    if (response === null) return;
                    this.handleStatus(keys[index], ProcessStatus.SUCCESS, notifyAfterEachObservable, response);
                    index++;
                },
            });
    }

    /**
     * @param index : number - index of file uploading in totalFilesUploading
     * @param status : ProcessStatus - status of file uploading. Can be SUCCESS or ERROR
     * @param response : ResponseI - response of file uploading on success
     * @returns
     */

    private handleStatus(
        index: number,
        status: ProcessStatus,
        notifyAfterEachObservable: boolean,
        response?: ResponseI
    ): void {
        if (this.totalFilesUploading[index] === undefined) return;

        // Get the route that triggered the upload
        const keyRoute = this.totalFilesUploading[index].triggerRoute!;

        // Set the status of the file in the totalFilesUploading array to show in the UI
        this.totalFilesUploading[index] = set(this.totalFilesUploading[index], 'status', status);

        // Find the file in the urlFileUploadingMap and set the response and status
        const filesBelongingToTriggerRoute = this.urlFileUploadingMap.get(keyRoute)!;

        const mapIndex = filesBelongingToTriggerRoute.findIndex(
            (file) => file.id === this.totalFilesUploading[index].id
        );

        if (!filesBelongingToTriggerRoute) return;

        filesBelongingToTriggerRoute[mapIndex] = set(filesBelongingToTriggerRoute[mapIndex], 'status', status);
        filesBelongingToTriggerRoute[mapIndex] = set(filesBelongingToTriggerRoute[mapIndex], 'response', response);

        // Check if for this route there are files pending to upload
        if (filesBelongingToTriggerRoute.some((file) => file.status === ProcessStatus.PENDING)) {
            // If notifyAfterEachObservable is true, then we need to send the file to the parent component
            if (notifyAfterEachObservable) {
                this.invianUploadingService.uploadFinishedNext = {
                    id: keyRoute,
                    filesUpload: [filesBelongingToTriggerRoute[mapIndex]],
                };
                filesBelongingToTriggerRoute[mapIndex] = set(
                    filesBelongingToTriggerRoute[mapIndex],
                    'status',
                    ProcessStatus.FINALIZED
                );
            }

            this.urlFileUploadingMap.set(keyRoute, filesBelongingToTriggerRoute);

            return;
        }

        // If notifyAfterEachObservable is true, then filter to send only the files that have not been sent yet
        if (notifyAfterEachObservable) {
            this.invianUploadingService.uploadFinishedNext = {
                id: keyRoute,
                filesUpload: filesBelongingToTriggerRoute.filter((file) => {
                    return file.status === ProcessStatus.SUCCESS || file.status === ProcessStatus.ERROR;
                }),
            };
        }
        // If notifyAfterEachObservable is false, then send all the files that have been uploaded
        else {
            this.invianUploadingService.uploadFinishedNext = {
                id: keyRoute,
                filesUpload: filesBelongingToTriggerRoute,
            };
        }

        this.urlFileUploadingMap.delete(keyRoute);
        if (this.urlFileUploadingMap.size === 0) {
            this.closeUploadingList();
        }
    }

    private closeUploadingList(): void {
        this.completed = true;

        this.timeOut = setTimeout(() => {
            this.opened = false;
            this.urlFileUploadingMap.clear();
            this.totalFilesUploading = [];
            this.requestToSend.clear();
            this.completed = false;
            this.isHide = false;
        }, 5000);
    }
}
