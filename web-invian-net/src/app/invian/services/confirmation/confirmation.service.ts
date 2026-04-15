import { Injectable } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { FuseConfirmationConfig } from '@fuse/services/confirmation';
import { FuseConfirmationDialogComponent } from '@fuse/services/confirmation/dialog/dialog.component';
import {
    changeEnvironmentConfig,
    deleteConfig,
    disableLicenceConfig,
    ensureActionConfig,
    ensurePublishConfig,
    ensureUnpublishConfig,
    hideLicenceConfig,
    logoutConfig,
    presentCloseConfig,
    queueReportConfig,
    requireActivityConfig,
    requireInputConfig,
    requireInputWithAsteriskConfig,
    unassignFaceConfig,
    withoutPermissionConfig,
} from '@invian/services/confirmation/confirmation.models';
import { merge } from 'lodash-es';

@Injectable({
    providedIn: 'root',
})
export class InvianConfirmationService {
    /**
     * Constructor
     */
    constructor(private matDialog: MatDialog) {}

    // -----------------------------------------------------------------------------------------------------
    // @ Public methods
    // -----------------------------------------------------------------------------------------------------

    changeEnvironment(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, changeEnvironmentConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    delete(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, deleteConfig, config);

        // Open the dialog
        return this.matDialog.open<FuseConfirmationDialogComponent>(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    disableLicence(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, disableLicenceConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    requireActivity(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, requireActivityConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    requireInput(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, requireInputConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    requireInputWithAsterisk(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, requireInputWithAsteriskConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    ensureAction(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, ensureActionConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    hideLicence(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, hideLicenceConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    logout(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, logoutConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    unassignFace(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, unassignFaceConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    unsavedChanges(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, presentCloseConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    ensureReportPublish(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, ensurePublishConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    ensureReportUnpublish(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, ensureUnpublishConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    withoutPermission(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, withoutPermissionConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }

    queueReport(
        config: FuseConfirmationConfig = {}
    ): MatDialogRef<FuseConfirmationDialogComponent, 'confirmed' | 'cancelled' | undefined> {
        // Merge the user config with the default config
        const userConfig = merge({}, queueReportConfig, config);

        // Open the dialog
        return this.matDialog.open(FuseConfirmationDialogComponent, {
            autoFocus: false,
            disableClose: !userConfig.dismissible,
            data: userConfig,
            panelClass: 'fuse-confirmation-dialog-panel',
        });
    }
}
