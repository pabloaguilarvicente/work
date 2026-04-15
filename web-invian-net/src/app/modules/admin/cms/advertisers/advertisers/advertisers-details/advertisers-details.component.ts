import { Component, OnInit, ViewChild } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { ActivatedRoute } from '@angular/router';
import { InvianCreatorUpdaterInfoComponent } from '@invian/components/creator-updater-info/creator-updater-info.component';
import { CreatorUpdaterMap } from '@invian/components/creator-updater-info/creator-updater-info.model';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { AssignedAdvertisersComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/advertisers/assigned-advertisers/assigned-advertisers.component';
import { UnassignedAdvertisersComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/advertisers/unassigned-advertisers/unassigned-advertisers.component';
import { AdvertisersBasicInformationComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/basic-information/basic-information.component';
import { AdvertisersBrandingComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/branding/branding.component';
import { AdvertisersContactsComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/contacts/contacts.component';
import { AdvertisersPersonalizationComponent } from '@modules/admin/cms/advertisers/advertisers/advertisers-details/personalization/personalization.component';
import { Advertiser, AdvertisingEntity, Agency } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { get } from 'lodash-es';
import { Observable, map } from 'rxjs';

@Component({
    selector: 'app-advertisers-details',
    templateUrl: './advertisers-details.component.html',
    imports: [
        MatTabsModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianCreatorUpdaterInfoComponent,
        AdvertisersBasicInformationComponent,
        AdvertisersBrandingComponent,
        AdvertisersContactsComponent,
        AdvertisersPersonalizationComponent,
        AssignedAdvertisersComponent,
        UnassignedAdvertisersComponent,
    ],
})
export class AdvertisersDetailsComponent implements OnInit {
    @ViewChild('basicInformation') basicInformation?: AdvertisersBasicInformationComponent;

    public advertiserId?: number;
    public entityType: AdvertisingEntity = AdvertisingEntity.Advertiser;
    public isCreating = true;
    public comesFromContacts = false;
    public creatorUpdater: CreatorUpdaterMap | null = null;

    public resultsData = {
        contacts: 0,
        advertisers: 0,
    };

    /**
     * Constructor
     */
    constructor(
        private activateRoute: ActivatedRoute,
        private invianConfirmation: InvianConfirmationService,
        private advertisersService: AdvertisersService
    ) {
        this.comesFromContacts = this.activateRoute.snapshot.queryParamMap.has('contacts');

        this.getEntityType();
    }

    ngOnInit(): void {
        this.activateRoute.params.subscribe((params) => {
            if (params['id']) {
                this.advertiserId = parseInt(params['id']);
                this.isCreating = false;

                this.getAdvertiser();
            }
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private getEntityType(): void {
        const detailsPage = this.activateRoute.snapshot.url[0].path.split('-')[0];

        if (detailsPage === 'agencies') {
            this.entityType = AdvertisingEntity.Agency;
        } else if (detailsPage === 'advertisers') {
            this.entityType = AdvertisingEntity.Advertiser;
        }
    }

    /**
     * Get advertiser data
     * @param id : number - Advertiser id
     */
    private getAdvertiser(): void {
        this.advertisersService.getAdvertiserById(this.advertiserId!).subscribe({
            next: (response) => {
                if (response.data) {
                    this.advertisersService.advertiser = response.data;
                    this.creatorUpdatorObject(response.data);
                }
            },
        });
    }

    /**
     * Set data of creator and updator
     * @param data : any - Data where creator and updator are
     */
    private creatorUpdatorObject(data: Advertiser): void {
        let creator, updater;

        // Verify created_at & created_by
        if (get(data, 'created_at') && get(data, 'created_by')) {
            const createdAt = get(data, 'created_at');
            const createdBy = get(data, 'created_by');

            creator = {
                id: createdBy,
                date: createdAt,
            };
        }

        // Verify & updated_by
        if (get(data, 'updated_at') && get(data, 'updated_by')) {
            const updatedAt = get(data, 'updated_at');
            const updatedBy = get(data, 'updated_by');

            updater = {
                id: updatedBy,
                date: updatedAt,
            };
        }

        if (creator?.id && updater?.id) {
            this.creatorUpdater = {
                creator: {
                    id: creator.id,
                    name: '',
                    date: creator.date,
                },
                updater: {
                    id: updater.id,
                    name: '',
                    date: updater.date,
                },
            };
        }
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onFullfilled(event: Advertiser | Agency): void {
        this.advertiserId = event.id;
    }

    /**
     * Alert User about  Unsaved Changes
     */
    public canExit(): Observable<boolean> | boolean {
        if (this.basicInformation?.basicInformation.dirty) {
            return this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .pipe(map((result) => result === 'confirmed'));
        } else {
            return true;
        }
    }
}
