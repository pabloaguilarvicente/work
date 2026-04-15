import { Component } from '@angular/core';

@Component({
    selector: 'magnite-svg',
    standalone: true,
    template: `
        <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
            <path
                class="fill-inherit"
                stroke-width="0"
                d="M117.06 800V51.2L302.33 800h192.08L680.87 45.58V800h118.69V0H575.51l-176.1 724.82L223.31 0H.44v800h116.62z"
            />
        </svg>
    `,
})
export class MagniteSVGComponent {}
