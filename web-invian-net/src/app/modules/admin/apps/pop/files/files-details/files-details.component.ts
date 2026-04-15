/* eslint-disable @typescript-eslint/no-explicit-any */
import { NgClass } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import { InvianFormSelectFieldComponent } from '@invian/components/form-select-field/form-select-field.component';
import { SelectorConfig } from '@invian/components/form-select-field/form-select-field.models';
import { InvianHeaderDetailsComponent } from '@invian/components/header-details/header-details.component';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { MediaMaxLength, typeImage, typeVideo } from '@invian/components/media-files/media-files.models';
import { InvianUploadComponent } from '@invian/components/upload/upload.component';
import { DateFormat, Dates } from '@invian/pipes/dates/dates.models';
import { InvianFileSizesPipe } from '@invian/pipes/file-sizes/file-sizes.pipe';
import { InvianFileTypePipe } from '@invian/pipes/file-type/file-type.pipe';
import { InvianConfirmationService } from '@invian/services/confirmation/confirmation.service';
import { InvianUploadingService } from '@invian/services/uploading-list/uploading-list.service';
import {
    CampaignsOptions,
    CheckingData,
    CheckingType,
    FormControlNames,
    defaultServiceParams,
} from '@modules/admin/apps/pop/files/files-details/files-details.model';
import { ViiaPopSettings } from '@modules/admin/apps/pop/settings/general/general.model';
import { GeneralSettingsPopService } from '@modules/admin/apps/pop/settings/general/general.service';
import { Advertiser } from '@modules/admin/cms/advertisers/advertisers/advertisers.models';
import { Campaign } from '@modules/admin/cms/campaigns/campaigns.models';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { ServiceParams } from '@shared/models/query-params';
import { ProfileService } from '@shared/services/profile.service';
import { addSeconds } from 'date-fns';
import { cloneDeep, get, isNil, isUndefined, merge, set } from 'lodash-es';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-files-details',
    templateUrl: 'files-details.component.html',
    imports: [
        NgClass,
        MatButtonModule,
        MatIconModule,
        MatMenuModule,
        MatTooltipModule,
        MatProgressSpinnerModule,
        TranslateModule,
        InvianHeaderDetailsComponent,
        InvianFormSelectFieldComponent,
        InvianUploadComponent,
        InvianFileTypePipe,
        InvianFileSizesPipe,
        InvianMediaFilesComponent,
    ],
})
export class FilesDetailsComponent implements OnDestroy, OnInit {
    private webWatermark = true;
    private onDestroy = new Subject<void>();

    public files: FormGroup[] = [];
    public loading = false;
    public mediaMaxLength = MediaMaxLength;
    public formGroup!: FormGroup;
    public allowedTypes: string[] = [...typeImage, ...typeVideo];
    public selectedOption = CampaignsOptions.with;
    public checkingTypeSelected = CheckingType.grouped;
    public checkingDataArray: CheckingData[] = [];

    public selectionOptions = [
        {
            value: CampaignsOptions.with,
            label: 'campaigns.with',
        },
        {
            value: CampaignsOptions.without,
            label: 'campaigns.without',
        },
    ];

    public checkingType = [
        {
            value: CheckingType.grouped,
            label: 'proof_grouping_type.grouped.label',
            caption: 'proof_grouping_type.grouped.description',
        },
        {
            value: CheckingType.detailed,
            label: 'proof_grouping_type.detailed.label',
            caption: 'proof_grouping_type.detailed.description',
        },
    ];

    public instructionsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row) => {
                if (!row?.type) return '';
                return this.translateService.instant(row.type + '.label');
            },
        },
        serviceParams: defaultServiceParams[FormControlNames.INSTRUCTIONS],
    };

    public advertisersSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'name',
            captions: (row: Advertiser | null) => {
                if (row?.is_agency) {
                    return this.translateService.instant('agency.media');
                } else {
                    return row?.agency
                        ? this.translateService.instant('by.label') + ' ' + row.agency?.name
                        : this.translateService.instant('advertiser.label');
                }
            },
            settings: {
                image: {
                    value: 'icon_url',
                    hidden: (row: Advertiser | null) => !row?.icon_url,
                },
                icon: {
                    value: (row: Advertiser | null) =>
                        row?.is_agency ? 'heroicons_outline:building-office' : 'heroicons_outline:user',
                    hidden: (row: Advertiser | null) => Boolean(row?.icon_url),
                },
            },
            tooltip: (row: Advertiser | null) =>
                !row?.enabled ? this.translateService.instant('advertiser.disabled.label') : null,
            disable: (row: Advertiser | null) => !row?.enabled,
        },
        serviceParams: defaultServiceParams[FormControlNames.ADVERTISERS],
    };

    public campaignsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row: Campaign | null) => row?.name + (row?.contract_code ? ` (${row.contract_code})` : ''),
            captions: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return '';

                return `${Dates.formatRange({
                    start: new Date(row.start_date + DateFormat.START_HOUR),
                    end: new Date(row.finish_date + DateFormat.END_HOUR),
                })} | ${this.translateService.instant('integrations.' + row.origin)}`;
            },
            status: (row: Campaign | null) => {
                if (!row?.start_date || !row?.finish_date) return null;

                const today = new Date();
                const start = new Date(row.start_date + DateFormat.START_HOUR);
                const end = new Date(row.finish_date + DateFormat.END_HOUR);

                if (today > end) {
                    return 'gray';
                }

                if (today > start && today < end) {
                    return 'success';
                }

                return 'slate';
            },
            tooltip: (row: Campaign | null) =>
                !row?.start_date || !row?.finish_date
                    ? this.translateService.instant('campaign.without_date_range')
                    : null,
            disable: (row: Campaign | null) => !row?.start_date || !row?.finish_date,
        },
        serviceParams: defaultServiceParams[FormControlNames.CAMPAIGNS],
    };

    public licencesSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: 'unit.name',
            captions: 'unit.face.type.name',
        },
    };

    public artsSelectorConfig: SelectorConfig = {
        fieldConfig: {
            value: 'id',
            labels: (row) => row.name + (row.media_id ? ` (${row.media_id})` : ''),
            captions: (row: any) => this.translateService.instant(row.type + '.label'),
            settings: {
                image: { value: 'path' },
            },
        },
    };

    /**
     * Constructor
     */
    constructor(
        private router: Router,
        private translateService: TranslateService,
        private invianConfirmation: InvianConfirmationService,
        private invianUploadingService: InvianUploadingService,
        private profileService: ProfileService,
        private generalSettingsPopService: GeneralSettingsPopService
    ) {
        this.formInit();
    }

    ngOnInit(): void {
        this.getSettings();
    }

    ngOnDestroy(): void {
        this.onDestroy.next();
        this.onDestroy.complete();
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Private methods
    // -----------------------------------------------------------------------------------------------------

    private formInit(): void {
        this.formGroup = new FormGroup({
            [FormControlNames.INSTRUCTIONS]: new FormControl<number | null>(null, Validators.required),
            [FormControlNames.ADVERTISERS]: new FormControl<number | null>(null),
            [FormControlNames.CAMPAIGNS]: new FormControl<number | null>(null, Validators.required),
            [FormControlNames.LICENCES]: new FormControl<number | null>(
                { value: null, disabled: true },
                Validators.required
            ),
            [FormControlNames.ARTS]: new FormControl<number | null>(
                { value: null, disabled: true },
                Validators.required
            ),
        });

        this.formGroup.controls[FormControlNames.INSTRUCTIONS].setValue(
            this.profileService.profile.client?.settings?.default_instructions_id
        );

        this.invianUploadingService.uploadFinished$.pipe(takeUntil(this.onDestroy)).subscribe((uploadedFiles) => {
            if (uploadedFiles.id !== this.router.routerState.snapshot.url) return;

            this.loading = false;
            this.files = [];
            this.checkingDataArray = [];

            this.router.navigate(['/apps/pop/reports']);
        });
    }

    /**
     * Get Settings
     */
    private getSettings(): void {
        this.generalSettingsPopService.getSettings<ViiaPopSettings[]>().subscribe({
            next: (response) => {
                if (response.data?.length > 0) {
                    this.webWatermark = get(response.data[0], 'options.watermark.web.enabled', true);
                }
            },
        });
    }

    private add(files: File[]): void {
        for (const key in files) {
            if (Object.prototype.hasOwnProperty.call(files, key)) {
                const file: File = files[key];
                const newFile = this.newFile(file);
                this.files.push(newFile);

                const checkingData: CheckingData = {
                    formGroup: new FormGroup({}),
                };

                if (this.selectedOption === CampaignsOptions.without) {
                    set(
                        checkingData,
                        'licencesServiceParams',
                        cloneDeep(defaultServiceParams[FormControlNames.LICENCES])
                    );
                    set(checkingData, 'artsServiceParams', cloneDeep(defaultServiceParams[FormControlNames.ARTS]));
                }

                if (this.checkingTypeSelected === CheckingType.detailed) {
                    set(
                        checkingData,
                        'campaignsServiceParams',
                        cloneDeep(defaultServiceParams[FormControlNames.CAMPAIGNS])
                    );
                }

                const formGroup: FormGroup = new FormGroup({
                    [FormControlNames.ARTS]: new FormControl<number | null>(
                        { value: this.profileService.profile.client?.settings.default_arts_id ?? 0, disabled: true },
                        Validators.required
                    ),
                    [FormControlNames.LICENCES]: new FormControl<number | null>(
                        { value: null, disabled: false },
                        Validators.required
                    ),
                });

                if (this.selectedOption === CampaignsOptions.with) {
                    formGroup.controls[FormControlNames.LICENCES].disable();
                    formGroup.addControl(FormControlNames.ADVERTISERS, new FormControl<number | null>(null));
                    formGroup.addControl(
                        FormControlNames.CAMPAIGNS,
                        new FormControl<number | null>({ value: null, disabled: false }, Validators.required)
                    );
                }

                setTimeout(() => {
                    formGroup
                        .get(FormControlNames.ARTS)
                        ?.setValue(this.profileService.profile.client?.settings.default_arts_id);
                });

                set(checkingData, 'formGroup', formGroup);

                this.checkingDataArray.push(checkingData);

                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => {
                    newFile.controls['path'].setValue(reader.result as string);
                };
            }
        }
    }

    private resetFormControlsSelect(key: FormControlNames, reload = true, index?: number): void {
        switch (key) {
            case FormControlNames.ADVERTISERS:
                this.resetFormControl(FormControlNames.ADVERTISERS, index);
                break;
            case FormControlNames.CAMPAIGNS:
                if (reload) {
                    this.updateServiceParams(key, cloneDeep(defaultServiceParams[FormControlNames.CAMPAIGNS]), index);
                }
                this.resetFormControl(FormControlNames.CAMPAIGNS, index);
                break;
            case FormControlNames.ARTS:
                if (reload) {
                    this.updateServiceParams(key, cloneDeep(defaultServiceParams[FormControlNames.ARTS]), index);
                }
                this.resetFormControl(FormControlNames.ARTS, index);
                break;
            case FormControlNames.LICENCES:
                if (reload) {
                    this.updateServiceParams(key, cloneDeep(defaultServiceParams[FormControlNames.LICENCES]), index);
                }
                this.resetFormControl(FormControlNames.LICENCES, index);
                break;
        }
    }

    /**
     * Update services params of an specific form group if the checking type is detailed or
     * the main form group if the checking type is grouped     *
     * @param key : FormControlNames - The key of the form control
     * @param serviceParams : ServiceParams - The new service params
     * @param index : number - The index of the checking data array
     */
    private updateServiceParams(key: FormControlNames, serviceParams: ServiceParams, index?: number): void {
        if (!isUndefined(index) && this.checkingDataArray[index]) {
            switch (key) {
                case FormControlNames.CAMPAIGNS:
                    this.checkingDataArray[index].campaignsServiceParams = serviceParams;
                    break;
                case FormControlNames.ARTS:
                    this.checkingDataArray[index].artsServiceParams = serviceParams;
                    break;
                case FormControlNames.LICENCES:
                    this.checkingDataArray[index].licencesServiceParams = serviceParams;
                    break;
            }
        } else {
            switch (key) {
                case FormControlNames.CAMPAIGNS:
                    this.campaignsSelectorConfig.serviceParams = serviceParams;
                    break;
                case FormControlNames.ARTS:
                    this.artsSelectorConfig.serviceParams = serviceParams;
                    break;
                case FormControlNames.LICENCES:
                    this.licencesSelectorConfig.serviceParams = serviceParams;
                    break;
            }
        }
    }

    private resetFormControl(key: FormControlNames, index?: number): void {
        this.formControl(key, index).setValue(null);
        this.formControl(key, index).markAsUntouched();
    }

    private formControl(key: string, index?: number): FormControl {
        if (!isUndefined(index) && this.checkingDataArray[index]) {
            return this.checkingDataArray[index].formGroup.controls[key] as FormControl;
        }

        return this.formGroup.controls[key] as FormControl;
    }

    private newFile(file: File): FormGroup {
        return new FormGroup({
            file: new FormControl<File>(file),
            path: new FormControl<string>(''),
        });
    }

    private prepareFileForm(data: any, file: FormGroup, secondsToAdd = 0): FormData {
        const formData = new FormData();
        const fileValue = file.value;

        const date = addSeconds(new Date(), secondsToAdd);

        formData.append('licences_id', data.licences_id);
        formData.append('arts_id', data.arts_id);
        formData.append('instructions_id', data.instructions_id);
        formData.append('file', fileValue.file);
        formData.append('captured_at', `${Dates.format(date, DateFormat.DATETIME_01)}${Dates.getTimeZone()}`);
        formData.append('captured_date_at', Dates.format(date, DateFormat.DATE_01));
        formData.append('set_datetime', this.webWatermark.toString());

        return formData;
    }

    private get formsValid() {
        return this.files.every((file) => !file.invalid);
    }

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    public onChangeCampaignsOption(option: CampaignsOptions): void {
        if (option === CampaignsOptions.with) {
            this.formControl(FormControlNames.ADVERTISERS).enable();

            this.formControl(FormControlNames.CAMPAIGNS).setValidators(Validators.required);
            this.formControl(FormControlNames.CAMPAIGNS).enable();

            this.formControl(FormControlNames.LICENCES).disable();
            this.resetFormControlsSelect(FormControlNames.LICENCES);

            this.formControl(FormControlNames.ARTS).disable();
            this.resetFormControlsSelect(FormControlNames.ARTS);
        } else {
            this.formControl(FormControlNames.ADVERTISERS).disable();
            this.resetFormControlsSelect(FormControlNames.ADVERTISERS);

            this.formControl(FormControlNames.CAMPAIGNS).removeValidators(Validators.required);
            this.formControl(FormControlNames.CAMPAIGNS).disable();
            this.resetFormControlsSelect(FormControlNames.CAMPAIGNS);

            this.formControl(FormControlNames.LICENCES).enable();
            this.resetFormControlsSelect(FormControlNames.LICENCES);

            this.formControl(FormControlNames.ARTS).enable();
            this.resetFormControlsSelect(FormControlNames.ARTS);
        }
    }

    public onChangeCheckingType(option: CheckingType): void {
        this.checkingTypeSelected = option;

        if (option === CheckingType.grouped) {
            this.formControl(FormControlNames.LICENCES).enable();
            this.formControl(FormControlNames.ARTS).enable();
        } else {
            this.formControl(FormControlNames.LICENCES).disable();
            this.formControl(FormControlNames.ARTS).disable();
        }
    }

    public onAdvertiserChange(data: any, index?: number): void {
        if (isNil(data)) {
            this.resetFormControlsSelect(FormControlNames.CAMPAIGNS, true, index);
            return;
        }

        this.resetFormControlsSelect(FormControlNames.CAMPAIGNS, false, index);
        this.formControl(FormControlNames.CAMPAIGNS, index).enable();

        this.updateServiceParams(
            FormControlNames.CAMPAIGNS,
            cloneDeep(
                merge(cloneDeep(defaultServiceParams[FormControlNames.CAMPAIGNS]), {
                    params: { advertisers: [data.id] },
                })
            ),
            index
        );

        this.resetFormControlsSelect(FormControlNames.LICENCES, false, index);
        this.resetFormControlsSelect(FormControlNames.ARTS, false, index);

        this.formControl(FormControlNames.LICENCES, index).disable();
        this.formControl(FormControlNames.ARTS, index).disable();
    }

    public onCampaignsChange(data: any, index?: number): void {
        if (isNil(data)) {
            this.resetFormControlsSelect(FormControlNames.LICENCES, true, index);
            this.formControl(FormControlNames.LICENCES, index).disable();
            return;
        }

        this.resetFormControlsSelect(FormControlNames.LICENCES, false, index);
        this.resetFormControlsSelect(FormControlNames.ARTS, false, index);

        this.formControl(FormControlNames.ARTS, index).disable();

        this.updateServiceParams(
            FormControlNames.LICENCES,
            cloneDeep(
                merge(cloneDeep(defaultServiceParams[FormControlNames.LICENCES]), { params: { campaign: data.id } })
            ),
            index
        );

        this.formControl(FormControlNames.LICENCES, index).enable();
    }

    public onLicencesChange(data: any, index?: number): void {
        if (isNil(data)) {
            this.resetFormControlsSelect(FormControlNames.ARTS, true, index);
            this.formControl(FormControlNames.ARTS, index).disable();
            return;
        }

        if (this.selectedOption === CampaignsOptions.without && this.checkingTypeSelected === CheckingType.detailed) {
            return;
        }

        this.resetFormControlsSelect(FormControlNames.ARTS, false, index);

        const artServiceParams =
            this.selectedOption === CampaignsOptions.with
                ? defaultServiceParams[FormControlNames.CAMPAIGN_ARTS]
                : defaultServiceParams[FormControlNames.ARTS];

        let params = {};

        if (this.selectedOption === CampaignsOptions.with) {
            params = {
                faces: [data.unit.face.id],
                campaigns: this.formControl(FormControlNames.CAMPAIGNS, index)?.value,
            };
        }

        this.updateServiceParams(
            FormControlNames.ARTS,
            cloneDeep(merge(cloneDeep(artServiceParams), { params })),
            index
        );

        this.formControl(FormControlNames.ARTS, index).enable();
    }

    public onFileChange(data: File[]): void {
        if (data.length === 0) return;
        this.add(data);
    }

    public delete(index: number): void {
        this.files.splice(index, 1);
        this.checkingDataArray.splice(index, 1);
    }

    public cancel() {
        if (!this.formsValid || this.files.length > 0) {
            this.invianConfirmation
                .unsavedChanges()
                .afterClosed()
                .subscribe((result) => {
                    if (result === 'confirmed') {
                        this.files = [];
                        this.checkingDataArray = [];
                        this.router.navigate(['/apps/pop/reports']);
                    }
                });
        } else {
            this.files = [];
            this.checkingDataArray = [];
            this.router.navigate(['/apps/pop/reports']);
        }
    }

    public onSave(): void {
        if (!this.formsValid) return;

        this.loading = true;
        const formDatas: FormData[] = [];
        this.formGroup.disable();

        if (this.checkingTypeSelected === CheckingType.grouped) {
            const body = {
                licences_id: this.formControl(FormControlNames.LICENCES).value,
                instructions_id: this.formControl(FormControlNames.INSTRUCTIONS).value,
                arts_id: this.formControl(FormControlNames.ARTS).value,
                files: this.files,
            };

            body.files.forEach((file: FormGroup, index: number) => {
                formDatas.push(this.prepareFileForm(body, file, index));
            });
        } else if (this.checkingTypeSelected === CheckingType.detailed) {
            this.checkingDataArray.forEach((checkingData, index) => {
                const checkingDataForm = {
                    licences_id: checkingData.formGroup.get(FormControlNames.LICENCES)?.value,
                    instructions_id: this.formControl(FormControlNames.INSTRUCTIONS).value,
                    arts_id: checkingData.formGroup.get(FormControlNames.ARTS)?.value,
                };

                const file = this.files[index];
                this.checkingDataArray[index].formGroup.disable();
                formDatas.push(this.prepareFileForm(checkingDataForm, file, index));
            });
        }

        this.invianUploadingService.uploadFilesNext = {
            route: '/pop/v2/files',
            formData: formDatas,
        };
    }

    public isInvalid(): boolean {
        const response = this.files.some((file) => file.invalid) || this.loading || this.files.length === 0;

        if (this.checkingTypeSelected === CheckingType.grouped) {
            return response || this.formGroup.invalid;
        } else {
            const values = Array.from(this.checkingDataArray!.values());
            return response || values.length === 0 || values.some((checkingData) => checkingData.formGroup!.invalid);
        }
    }
}
