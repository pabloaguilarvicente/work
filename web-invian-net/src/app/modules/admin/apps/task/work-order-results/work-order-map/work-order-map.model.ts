export const statusList = {
    pending: {
        selected: {
            text: '#e2445c',
            border: '#FFFFFF',
            icon: './images/markers-map/circle/border_red.svg',
        },
        unselected: {
            text: '#ffffff',
            border: '#FFFFFF',
            icon: './images/markers-map/circle/bg_red.svg',
        },
    },
    finalized: {
        selected: {
            text: '#00c875',
            icon: './images/markers-map/circle/border_green.svg',
        },
        unselected: {
            text: '#ffffff',
            icon: './images/markers-map/circle/bg_green.svg',
        },
    },
    warning: {
        selected: {
            text: '#fdab3d',
            icon: './images/markers-map/circle/border_yellow.svg',
        },
        unselected: {
            text: '#ffffff',
            icon: './images/markers-map/circle/bg_yellow.svg',
        },
    },
    group: {
        selected: {
            text: '#fdab3d',
            icon: './images/markers-map/circle/border_group.svg',
        },
        unselected: {
            text: '#ffffff',
            icon: './images/markers-map/circle/bg_group.svg',
        },
    },
};

export const defaultMarkerLabel = {
    text: '',
    color: '',
    fontWeight: 'bold',
    fontSize: '16px',
};
