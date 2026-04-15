import { NgClass } from '@angular/common';
import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { InvianMediaFilesComponent } from '@invian/components/media-files/media-files.component';
import { User, getColorForId } from '@invian/components/user/user.model';
import { ImageSizes } from '@invian/pipes/images/images.models';

@Component({
    selector: 'invian-user',
    imports: [NgClass, InvianMediaFilesComponent],
    templateUrl: './user.component.html',
})
export class InvianUserComponent implements OnChanges {
    public userColor = 'bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-200';

    @Input() user?: User | null;

    /** User id */
    @Input() id?: number;

    /** Person name */
    @Input() name?: string;

    /** Person lastname */
    @Input() lastname?: string;

    /** Avatar url */
    @Input() path?: string;

    /** Size of the image */
    @Input() size?: keyof typeof ImageSizes;

    /** Maximizable avatar */
    @Input() maximizable = false;

    ngOnChanges(simpleChanges: SimpleChanges): void {
        if ('user' in simpleChanges && this.user) {
            this.userColor = getColorForId(this.user.id);
            this.name = this.user.name;
            this.lastname = this.user.lastname;
            this.path = this.user.avatar_url;
        }

        if ('id' in simpleChanges && this.id) {
            this.userColor = getColorForId(this.id);
        }
    }
}
