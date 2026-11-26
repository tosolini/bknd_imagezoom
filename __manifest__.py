{
    'name': 'Backend Image Zoom',
    'version': '19.0.1.0.0',
    'category': 'Web',
    'summary': 'Interactive image zoom for Odoo backend Form and Kanban views',
    'description': """
Backend Image Zoom
==================

Add an interactive zoom overlay to backend image fields in Odoo 19.

Main features:
- zoom overlay for backend images
- support for Form and Kanban views
- configurable zoom levels and zoom step
- optional image pan and drag support
- per-view activation for Form and Kanban
- optional restriction to selected models
""",
    'author': 'Walter Tosolini',
    'website': 'https://www.tosolini.info',
    'images': [
        'static/description/overview.svg',
        'static/description/settings.svg',
        'static/description/interactive_overlay.svg',
        'static/description/form_kanban_support.svg',
        'static/description/practical_controls.svg',
        'static/description/optional_pan.svg',
        'static/description/model_restriction.svg',
        'static/description/admin_friendly.svg',
    ],
    'depends': ['base', 'base_setup', 'web'],
    'data': [
        'data/ir_config_parameter_data.xml',
        'views/res_config_settings_views.xml',
    ],
    'assets': {
        'web.assets_backend': [
            'bknd_imagezoom/static/src/scss/image_zoom.scss',
            'bknd_imagezoom/static/src/js/image_zoom.js',
        ],
    },
    'application': False,
    'installable': True,
    'auto_install': False,
    'license': 'LGPL-3',
}
