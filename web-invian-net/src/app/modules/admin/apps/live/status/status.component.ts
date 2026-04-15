/* eslint-disable @typescript-eslint/no-explicit-any */
import { DOCUMENT, NgClass } from '@angular/common';
import { Component, ElementRef, Inject, OnInit } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianBreadCrumbComponent } from '@invian/components/bread-crumb/bread-crumb.component';
import { InvianCallbackPipe } from '@invian/pipes/callback/callback.pipe';
import { InvianNumbersPipe } from '@invian/pipes/numbers/numbers.pipe';
import { LiveCardsComponent } from '@modules/admin/apps/live/status/live-cards/live-cards.component';
import { LiveOptionsComponent } from '@modules/admin/apps/live/status/live-options/live-options.component';
import { LiveStatusGrouped } from '@modules/admin/apps/live/status/status.model';
import { StatusService } from '@modules/admin/apps/live/status/status.service';
import { TranslateModule } from '@ngx-translate/core';
import { get, groupBy } from 'lodash-es';

@Component({
    selector: 'app-status',
    templateUrl: './status.component.html',
    imports: [
        NgClass,
        MatTooltipModule,
        MatButtonModule,
        MatIconModule,
        MatSidenavModule,
        TranslateModule,
        InvianCallbackPipe,
        InvianBreadCrumbComponent,
        InvianNumbersPipe,
        LiveCardsComponent,
        LiveOptionsComponent,
    ],
})
export class StatusComponent implements OnInit {
    public fullscreen = false;
    private element: any;
    public mode = 'side';
    public isClosed = true;
    public counterData: LiveStatusGrouped[] = [];

    constructor(
        private el: ElementRef,
        @Inject(DOCUMENT) private document: Document,
        private statusService: StatusService
    ) {}

    ngOnInit(): void {
        this.mode = window.innerWidth > 960 ? 'side' : 'over';
        this.getCounterData();
        window.addEventListener('resize', this.onWindowResize.bind(this));
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Close fullscreen mode
     */
    private closeFullScreen(): void {
        if (this.document.exitFullscreen) {
            this.document.exitFullscreen();
        } else if (this.element.mozCancelFullScreen) {
            this.element.mozCancelFullScreen();
        } else if (this.element.webkitExitFullscreen) {
            this.element.webkitExitFullscreen();
        } else if (this.element.msExitFullscreen) {
            this.element.msExitFullscreen();
        }
    }

    /**
     * Activate fullscreen mode
     */
    private activateFullScreen(): void {
        if (this.element.requestFullscreen) {
            this.element.requestFullscreen();
        } else if (this.element.mozRequestFullScreen) {
            this.element.mozRequestFullScreen();
        } else if (this.element.webkitRequestFullscreen) {
            this.element.webkitRequestFullscreen();
        } else if (this.element.msRequestFullscreen) {
            this.element.msRequestFullscreen();
        }
    }

    private getCounterData() {
        this.statusService.getLiveCounter().subscribe({
            next: (response) => {
                const grouped = groupBy(response.data, 'status');
                this.counterData = [
                    {
                        status: 'ok',
                        total: get(grouped, 'ok[0].total', 0) as number,
                    },
                    {
                        status: 'warning',
                        total:
                            (get(grouped, 'warning[0].total', 0) as number) +
                            (get(grouped, 'error[0].total', 0) as number),
                    },
                ];
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Adjust sidenav mode on window resize
     */
    public onWindowResize(): void {
        this.mode = window.innerWidth > 960 ? 'side' : 'over';
    }

    /**
     * Toggle fullscreen mode
     */
    public toggleFullScreen(): void {
        this.fullscreen = !this.fullscreen;
        this.element = this.el.nativeElement;

        if (this.fullscreen) {
            this.activateFullScreen();
        } else {
            this.closeFullScreen();
        }
    }

    public getBackgroundColorStatus(status: string) {
        switch (status) {
            case 'ok':
                return 'bg-success-50 text-success-800 dark:bg-white dark:bg-opacity-5 dark:text-success-500';
            case 'warning':
                return 'bg-error-50 text-error-800 dark:bg-white dark:bg-opacity-5 dark:text-error-500';
            default:
                return '';
        }
    }

    /**
     * Indicates that a click has been made on the backdrop.
     */
    public onBackdropClick(): void {
        this.isClosed = true;
    }
}
