import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
    LockInfoDialogData,
    LockInfoDialogV2Component,
} from '@invian/components/lock-info/lock-info-dialog-v2/lock-info-dialog-v2.component';
import { LockedFaceData } from '@invian/components/lock-info/lock-info.model';
import { Opportunity } from '@modules/admin/apps/nucleooh_v2/opportunities/opportunity.model';
import { PlatformRole } from '@modules/auth/sign-in/sign-in.models';
import { Opportunity as NucOpportunity } from '@modules/nucleooh/opportunities/opportunity.model';
import { TranslateModule } from '@ngx-translate/core';
import { isNil } from 'lodash-es';

@Component({
    selector: 'invian-lock-info',
    templateUrl: './lock-info.component.html',
    imports: [
        MatButtonModule,
        MatIconModule,
        MatProgressSpinnerModule,
        MatTooltipModule,
        MatBadgeModule,
        TranslateModule,
    ],
})
export class LockInfoComponent implements OnChanges {
    @Input() editable = false;
    @Input() faceLocked?: LockedFaceData[];
    @Input() opportunity?: Partial<Opportunity> | Partial<NucOpportunity>;
    @Input() forceLockStatus? = false;
    @Input() showDetailsButton = true;
    @Input() typeService: PlatformRole = 'media_owner';

    /**
     * Event to emit when the lock status is changed.
     * True if the lock is active, false otherwise.     *
     */
    @Output() changeLockStatus = new EventEmitter<boolean>();

    /**
     * Indicates if the component has been modified.
     */
    public modified = false;
    /**
     * Indicates if the lock is active.
     * True if it is lock, false otherwise.
     */
    public modifiedState = false;

    protected typeLock: 'approval' | 'reservation' = 'reservation';

    /**
     * Constructor
     */
    constructor(private matDialog: MatDialog) {}

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['faceLocked']?.currentValue) {
            this.modifiedState = changes['faceLocked'].currentValue.some((face: LockedFaceData) => {
                return face.opportunity.id === this.opportunity?.id;
            });

            if (
                changes['faceLocked'].currentValue.some((face: LockedFaceData) => {
                    return face.type === 'approval';
                })
            ) {
                this.typeLock = 'approval';
            }
        }

        if (!isNil(changes['forceLockStatus']?.currentValue)) {
            this.modifiedState = changes['forceLockStatus'].currentValue;
            this.modified = true;
        } else {
            this.modified = false;
            if (!this.opportunity || !this.faceLocked) return;

            this.modifiedState = this.faceLocked.some((face: LockedFaceData) => {
                return face.opportunity.id === this.opportunity?.id;
            });
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public openDialogToShowLock(): void {
        if (!this.opportunity) return;

        this.matDialog.open(LockInfoDialogV2Component, {
            width: '100%',
            maxWidth: '800px',
            autoFocus: false,
            closeOnNavigation: true,
            data: {
                opportunity: this.opportunity,
                faceLocked: this.faceLocked,
                typeService: this.typeService,
            } as LockInfoDialogData,
        });
    }

    public toggleLock(value: boolean): void {
        if (!this.editable) return;

        this.modifiedState = value;

        this.changeLockStatus.emit(value);

        if (this.faceLocked!.length > 0 && !value) {
            this.modified = true;
            return;
        }

        if (this.faceLocked!.length === 0 && value) {
            this.modified = true;
            return;
        }

        this.modified = false;
    }
}
