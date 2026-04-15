import { Component, EventEmitter, Input, OnDestroy, OnInit, Output } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { Router } from '@angular/router';
import { FuseConfirmationService } from '@fuse/services/confirmation';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianMessagesService } from '@invian/services/messages/messages.service';
import { Advertiser, AdvertisingEntity, Agency } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { AdvertisersService } from '@modules/admin/cms/advertisers/advertisers/advertisers.service';
import { TranslateModule } from '@ngx-translate/core';
import { removeNulls } from '@shared/functions/remove-nulls';
import { trimForm } from '@shared/functions/trimForm';
import { SortDirection } from '@shared/models/query-params';
import { ResponseI } from '@shared/models/response.models';
import { CancelationService } from '@shared/services/cancelation.service';
import { ClientsService } from '@shared/services/clients.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'advertisers-basic-information',
    templateUrl: './basic-information.component.html',
    imports: [
        MatButtonModule,
        MatSlideToggleModule,
        MatProgressSpinnerModule,
        ReactiveFormsModule,
        MatFormFieldModule,
        MatInputModule,
        MatSelectModule,
        TranslateModule,
        InvianFormSelectFieldComponent,
    ],
})
export class AdvertisersBasicInformationComponent implements OnInit, OnDestroy {
    private advertiser?: Advertiser;
    private onDestroy = new Subject<void>();

    public basicInformation!: FormGroup;
    public isLoading = false;
    public required_advertiser_tin = this.clientsService.settings?.required_advertiser_tin || false;

    public typeSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'value',
            labels: 'name',
        },
        dataSource: [
            { value: false, name: 'advertiser.label' },
            { value: true, name: 'agency.label' },
        ],
    };

    public types = [
        { id: 'advertiser', name: 'advertiser.label' },
        { id: 'agency', name: 'agency.label' },
    ];

    public priorities = [
        { id: 'low', name: 'low.label' },
        { id: 'medium', name: 'medium.label' },
        { id: 'high', name: 'high.label' },
    ];

    public configurationAdvertiserType: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
        },
        serviceParams: {
            route: 'types/advertisers',
            params: {
                sort: { name: SortDirection.ASC },
                fields: ['id', 'name'],
                contains: { fields: ['name'] },
            },
        },
        dataSource: [],
    };

    @Input() id?: number | null;
    @Input() entityType: AdvertisingEntity = AdvertisingEntity.Advertiser;

    @Output() fullfilled = new EventEmitter<Advertiser | Agency>();

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private invianMessages: InvianMessagesService,
        private fuseConfirmationService: FuseConfirmationService,
        private cancelationService: CancelationService,
        private advertiserService: AdvertisersService,
        private clientsService: ClientsService
    ) {}

    ngOnInit(): void {
        this.basicInformation = new FormGroup({
            is_agency: new FormControl<boolean>(false, Validators.required),
            name: new FormControl<string | null>(null, Validators.required),
            business_name: new FormControl<string | null>(null, Validators.required),
            priority: new FormControl<string>('low', Validators.required),
            types_advertisers_id: new FormControl<string | null>(null),
            tin: new FormControl<string | null>(
                null,
                this.required_advertiser_tin ? Validators.required : Validators.nullValidator
            ),
            address: new FormControl<string | null>(null),
            enabled: new FormControl<boolean>(true),
        });

        if (this.id) {
            this.basicInformation.controls['is_agency'].disable();
            this.getAdvertiser();
            return;
        }

        this.basicInformation.controls['is_agency'].setValue(this.entityType === AdvertisingEntity.Agency);

        this.basicInformation.controls['is_agency'].valueChanges.subscribe((value: boolean) => {
            this.entityType = value ? AdvertisingEntity.Agency : AdvertisingEntity.Advertiser;

            this.changeRouteByType(this.entityType);
        });
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Change route by type of advertiser
     * @param type : AdvertisingEntity - type of advertiser
     */
    private changeRouteByType(type: AdvertisingEntity): void {
        if (type === AdvertisingEntity.Advertiser) {
            this.router.navigate(['/cms/advertisers/advertisers/advertisers-details']);
        } else if (type === AdvertisingEntity.Agency) {
            this.router.navigate(['/cms/advertisers/agencies/agencies-details']);
        }
    }

    /**
     * Get advertiser or agency data
     */
    private getAdvertiser(): void {
        this.advertiserService.advertiser.pipe(takeUntil(this.onDestroy)).subscribe((advertiser) => {
            if (advertiser) {
                this.advertiser = advertiser;

                this.basicInformation.patchValue(this.advertiser);

                if (this.advertiser.type) {
                    this.basicInformation.controls['types_advertisers_id'].setValue(this.advertiser.type?.id);
                    this.configurationAdvertiserType.dataSource = [this.advertiser.type];
                }

                this.entityType = this.advertiser.is_agency ? AdvertisingEntity.Agency : AdvertisingEntity.Advertiser;

                this.basicInformation.controls['is_agency'].disable();
            }
        });
    }

    /**
     * Lunch success message and set id of advertiser
     * @param response : ResponseI - response from server
     */
    private handleSuccess(response: ResponseI<Advertiser>): void {
        this.invianMessages.success(response.message);

        this.id = response.data.id;
        this.advertiser = response.data;
        this.advertiserService.advertiser = response.data;

        this.fullfilled.emit(this.advertiser);

        this.basicInformation.controls['is_agency'].disable();

        this.basicInformation.enable();
        this.isLoading = false;

        this.basicInformation.markAsPristine();
    }

    private handleSaveAdvertiser(): void {
        this.basicInformation.disable();
        this.isLoading = true;

        if (this.id) {
            this.updateAdvertiser();
        } else {
            this.addAdvertiser();
        }
    }

    private updateAdvertiser(): void {
        if (!this.id) return;

        const params = this.basicInformation.value;

        this.advertiserService.updateAdvertiser(params, this.id).subscribe({
            next: (response) => {
                this.handleSuccess(response);
            },
            error: () => {
                this.basicInformation.enable();
                this.isLoading = false;
            },
        });
    }

    private addAdvertiser(): void {
        const params = this.basicInformation.value;

        this.advertiserService.addAdvertiser(removeNulls(params)).subscribe({
            next: (response) => {
                this.handleSuccess(response);
            },
            error: () => {
                this.isLoading = false;
            },
        });
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    /**
     * Cancel changes
     */

    public onCancel(): void {
        this.cancelationService
            .onCancel(Boolean(this.id), this.basicInformation.dirty, '/cms/advertisers/advertisers', () => {
                this.getAdvertiser();
            })
            .subscribe((result: boolean) => {
                if (result) {
                    this.basicInformation.markAsPristine();
                }
            });
    }

    /**
     * Call service to save or update advertiser or agency
     */
    public onSave(): void {
        if (this.basicInformation.invalid || !this.basicInformation.dirty) {
            return;
        }

        trimForm(this.basicInformation);

        if (this.basicInformation.get('tin')?.value) {
            this.handleSaveAdvertiser();
            return;
        }

        this.fuseConfirmationService
            .open({
                title: 'advertisers_confirmation.title',
                message: '',
                template: [
                    {
                        label: 'strong',
                        text: 'advertisers_confirmation.strong',
                    },
                    {
                        label: 'span',
                        text: 'advertisers_confirmation.span',
                    },
                ],
                icon: {
                    show: true,
                    name: 'heroicons_outline:exclamation-triangle',
                    color: 'warning',
                },
                actions: {
                    confirm: {
                        show: true,
                        label: 'yes.label',
                        color: 'primary',
                    },
                    cancel: {
                        show: true,
                        label: 'no.label',
                    },
                },
            })
            .afterClosed()
            .subscribe((response) => {
                if (response === 'confirmed') {
                    this.handleSaveAdvertiser();
                }
            });
    }
}
