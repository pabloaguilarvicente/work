import {
    AfterViewInit,
    Component,
    ElementRef,
    EventEmitter,
    Input,
    OnDestroy,
    OnInit,
    Output,
    ViewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import { InvianHlsVideoComponent } from '@invian/components/hls/hls.component';
import { InvianResizeObserverDirective } from '@invian/directives/resize-observer/resize-observer.directive';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { LiveLicence } from '@modules/admin/apps/live/settings/licences/licences.model';
import { CameraStatusComponent } from '@modules/admin/apps/live/status/live-cards/camera-status/camera-status.component';
import { GenerateIncidenceComponent } from '@modules/admin/apps/live/status/live-cards/generate-incidence/generate-incidence.component';
import { IncidenceGenerated } from '@modules/admin/apps/live/status/status.model';
import { StatusService } from '@modules/admin/apps/live/status/status.service';
import { TranslateModule } from '@ngx-translate/core';
import { PageSizeService } from '@shared/services/page-size.service';
import { debounce } from 'lodash-es';
import { Subject, Subscription, takeUntil } from 'rxjs';

interface CardPositon {
    top: number;
    left: number;
}

@Component({
    selector: 'live-cards',
    templateUrl: './live-cards.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatTooltipModule,
        MatMenuModule,
        TranslateModule,
        InvianHlsVideoComponent,
        InvianResizeObserverDirective,
    ],
})
export class LiveCardsComponent implements OnInit, OnDestroy, AfterViewInit {
    @ViewChild('camerasContainer') container!: ElementRef;

    /**
     * Indicates the mode of the drawer.
     */
    @Input() mode = 'side';

    /**
     * Indicates if the drawer is open or not.
     */
    @Input() drawerOpen = false;

    /**
     * Emits an event when the drawer is toggled.
     */
    @Output() drawerToggle = new EventEmitter();

    /**
     * List of lives to show.
     */
    public liveFaces: LiveLicence[] = [];

    /**
     * Indicates if the faces are loading.
     */
    public loadingFaces = true;

    /**
     * Stores the amount of faces to show in the skeleton loader.
     */
    public skeletonFaces = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

    /**
     * Stores the ID of a license from which an automatic screenshot will be taken.
     */
    private licenceIdScreenshot = -1;

    /**
     * Stores the width and height of the cards and the position of each card.
     */
    public cardWidth = 0;
    public cardHeight = 0;
    public positions: CardPositon[] = [];
    public selectionMode = false;
    public takeScreenshot = new Subject<number>();
    private liveFacesSubscription!: Subscription;
    private onDestroy = new Subject<void>();
    private viewInitialized = false;

    constructor(
        public pageSizeService: PageSizeService,
        private matDialog: MatDialog,
        private invianMessages: InvianMessagesService,
        private statusService: StatusService
    ) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Lifecycle hooks
    // -----------------------------------------------------------------------------------------------------

    ngOnInit() {
        this.statusService.loadingFaces$.pipe(takeUntil(this.onDestroy)).subscribe((loadingFaces) => {
            this.loadingFaces = loadingFaces;
        });
    }

    ngAfterViewInit() {
        this.liveFacesSubscription = this.getLiveFaces();

        this.statusService.selectedLiveFaces$.pipe(takeUntil(this.onDestroy)).subscribe((selectedLiveFaces) => {
            if (selectedLiveFaces) {
                this.selectionMode = true;
                this.liveFacesSubscription.unsubscribe();
                this.liveFaces = Array.from(selectedLiveFaces.values());
                if (this.container) {
                    this.getDimensionsAndPosition(
                        this.container.nativeElement.clientWidth,
                        this.container.nativeElement.clientHeight,
                        this.liveFaces.length
                    );
                }
            } else {
                this.liveFacesSubscription = this.getLiveFaces();
            }
        });
    }

    ngOnDestroy(): void {
        if (this.liveFacesSubscription) {
            this.liveFacesSubscription.unsubscribe();
        }
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getLiveFaces(): Subscription {
        return this.statusService.liveFaces$.subscribe((liveFaces) => {
            this.liveFaces = liveFaces;

            if (!this.container || liveFaces.length === 0) return;

            this.getDimensionsAndPosition(
                this.container.nativeElement.clientWidth,
                this.container.nativeElement.clientHeight,
                this.liveFaces.length
            );
        });
    }

    /**
     * Calculates the width and height of the cards and the position of each card
     * @param containerWidth : number - The width of the container
     * @param containerHeight : number - The height of the container
     * @param elementsLength : number - The length of the elements to show
     */
    private getDimensionsAndPosition(containerWidth: number, containerHeight: number, elementsLength: number) {
        const padding = 1;

        const rowLength = Math.ceil(Math.sqrt(elementsLength));
        const rows = Math.ceil(elementsLength / rowLength);

        const liveWidth = Math.floor(containerWidth / rowLength) - padding;
        const liveHeight = Math.floor(containerHeight / rows) - padding;

        const xGap = (containerWidth - liveWidth * rowLength) / (rowLength - 1);
        const yGap = (containerHeight - liveHeight * rows) / (rows - 1);

        const livePositions: CardPositon[] = [];

        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < rowLength; column++) {
                const left = column * (liveWidth + xGap);
                const top = row * (liveHeight + yGap);
                livePositions.push({ top, left });
            }
        }

        this.cardWidth = liveWidth;
        this.cardHeight = liveHeight;
        this.positions = livePositions;
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Handle the resize of the container with a debounce function
     */
    onResize = debounce(
        (event: ResizeObserverEntry) => {
            this.getDimensionsAndPosition(event.contentRect.width, event.contentRect.height, this.liveFaces.length);
        },
        300,
        { leading: false, trailing: true }
    );

    /**
     * Toggle the drawer
     */
    public toggleDrawer(): void {
        this.drawerOpen = !this.drawerOpen;
        this.drawerToggle.emit();
    }

    /**
     * Open a dialog and send the data to generate the incidence
     * @param event : {screenshot: string, screenshotURL: string} - The screenshot and the screenshotURL
     * @param face : LiveLicence - The licence of the face to generate the incidence
     */
    public openDialogToGenerateIncidence(event: Partial<IncidenceGenerated>, face: LiveLicence) {
        if (!event?.screenshot || !event?.screenshotURL) {
            this.invianMessages.open({
                type: 'warning',
                message: 'no_screenshot.label',
            });
            return;
        }
        this.matDialog
            .open(GenerateIncidenceComponent, {
                width: '95%',
                maxWidth: '500px',
                disableClose: true,
                data: {
                    screenshot: event.screenshot,
                    screenshotURL: event.screenshotURL,
                    faceId: face.unit.face.id,
                    unitId: face.unit.id,

                    faceType: face.unit.face.type.name,
                    unitName: face.unit.name,
                },
            })
            .afterClosed()
            .subscribe(() => {
                this.licenceIdScreenshot = -1;
            });
    }

    /**
     * Open a dialog to see the camera status
     * @param face : LiveLicence - The licence of the face to see the camera status
     */
    public openDialogToSeeCameraStatus(face: LiveLicence) {
        this.matDialog.open(CameraStatusComponent, {
            maxWidth: '1200px',
            width: '98%',
            data: {
                licenceId: face.id,
                faceType: face.unit.face?.type?.name,
                unitName: face.unit.name,
            },
        });
    }
}
