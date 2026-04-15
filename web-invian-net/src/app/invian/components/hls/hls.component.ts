/* eslint-disable @typescript-eslint/no-unused-expressions */
import { NgClass } from '@angular/common';
import { Component, ElementRef, EventEmitter, Input, OnDestroy, OnInit, Output, ViewChild } from '@angular/core';
import { environment } from '@environment';
import { FuseAlertComponent } from '@fuse/components/alert';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { TranslateModule } from '@ngx-translate/core';
import { prepareUrl } from '@shared/functions/prepare-url';
import Hls, { ErrorData, Events } from 'hls.js';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'invian-hls',
    templateUrl: './hls.component.html',
    imports: [NgClass, FuseAlertComponent, TranslateModule],
})
export class InvianHlsVideoComponent implements OnInit, OnDestroy {
    @ViewChild('streamVideo') streamVideo!: ElementRef<HTMLVideoElement>;

    @Input() id?: number;
    @Input() licence?: LiveLicence;
    @Input() takeScreenshot?: Subject<number>;
    @Input() maxHeight = 500;

    @Output() screenshot = new EventEmitter();
    @Output() errorLive = new EventEmitter<number>();

    error = '';

    private streamVideoNativeElement!: HTMLMediaElement;
    private loadComplete = false;
    private hls: Hls;
    private onDestroy = new Subject<void>();

    private timeout: ReturnType<typeof setTimeout> | null = null;

    private defConf = {
        maxBufferSize: 1 * 1000 * 1000,
        startFragPrefetch: true,
        liveDurationInfinity: true,
        maxLiveSyncPlaybackRate: 2,
        nudgeOffset: 60,
        nudgeMaxRetry: 1000,
        fragLoadingMaxRetry: 300000,
        fragLoadingMaxRetryTimeout: 1000,
    };

    constructor() {
        this.hls = new Hls(this.defConf);
    }

    ngOnInit(): void {
        this.takeScreenshot?.pipe(takeUntil(this.onDestroy)).subscribe((num) => {
            if (num === this.id) {
                this.captureImage();
            }
        });

        this.timeout = setTimeout(() => {
            if (!this.streamVideo) return;

            if (!this.licence?.streaming_url) {
                this.error = 'INVALID_URL';
                return;
            }

            const videoURL = prepareUrl(this.licence?.streaming_url, environment.oldWebUrl);

            this.streamVideoNativeElement = this.streamVideo.nativeElement;

            if (Hls.isSupported() && this.streamVideoNativeElement) {
                this.loadComplete = false;
                this.hls.loadSource(videoURL);
                this.hls.attachMedia(this.streamVideoNativeElement);

                this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
                    this.loadComplete = true;
                    this.streamVideoNativeElement.play();
                });

                this.hls.on(Hls.Events.LEVEL_LOADED, () => {
                    this.error = '';
                });

                this.handleHslErrors();
            }
            // application/vnd.apple.mpegurl is a MIME type used for HLS streams in some Apple browsers (Safari).
            else if (this.streamVideoNativeElement.canPlayType('application/vnd.apple.mpegurl')) {
                this.streamVideoNativeElement.src = videoURL;
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handle HLS errors
     */
    private handleHslErrors(): void {
        this.hls.on(Hls.Events.ERROR, (event: Events, data: ErrorData) => {
            switch (data.type) {
                case Hls.ErrorTypes.NETWORK_ERROR:
                    this.error = 'NETWORK_ERROR';
                    this.errorLive.emit(this.licence?.id || 0);
                    this.hls.startLoad();
                    break;
                case Hls.ErrorTypes.MEDIA_ERROR:
                    this.error = 'MEDIA_ERROR';
                    this.errorLive.emit(this.licence?.id || 0);
                    this.hls.recoverMediaError();
                    break;
                default:
                    this.error = 'DEFAULT';
                    this.errorLive.emit(this.licence?.id || 0);
                    this.hls.destroy();
                    break;
            }
        });

        this.hls.on(Hls.Events.MANIFEST_PARSED, () => {
            this.error = '';
        });
    }

    /**
     * Capture image from video stream
     */
    private captureImage(): void {
        const video = this.streamVideo.nativeElement;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
            if (!blob) {
                this.screenshot.emit({
                    screenshot: null,
                    screenshotURL: null,
                });
                return;
            }

            const file = new File([blob], 'captured_image.png', { type: 'image/png' });
            const imageURL = URL.createObjectURL(file);
            this.screenshot.emit({
                screenshot: file,
                screenshotURL: imageURL,
            });
        }, 'image/png');
    }

    ngOnDestroy(): void {
        if (!this.loadComplete) {
            this.hls.stopLoad();
        }
        if (this.hls) {
            this.hls.destroy();
        }

        this.onDestroy.next();
        this.onDestroy.complete();
        this.timeout && clearTimeout(this.timeout);
    }
}
