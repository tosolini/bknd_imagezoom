# -*- coding: utf-8 -*-
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).

from odoo import _, api, fields, models
from odoo.exceptions import ValidationError


class ResConfigSettings(models.TransientModel):
    _inherit = 'res.config.settings'

    imagezoom_enabled = fields.Boolean(
        string='Enable Backend Image Zoom',
        default=True,
    )
    imagezoom_default_zoom = fields.Float(
        string='Initial Zoom Level',
        default=2.0,
        digits=(16, 2),
    )
    imagezoom_max_zoom = fields.Float(
        string='Maximum Zoom Level',
        default=5.0,
        digits=(16, 2),
    )
    imagezoom_zoom_step = fields.Float(
        string='Zoom Step',
        default=0.25,
        digits=(16, 2),
    )
    imagezoom_enable_pan = fields.Boolean(
        string='Enable Image Dragging',
        default=True,
    )
    imagezoom_enable_form = fields.Boolean(
        string='Enable in Form',
        default=True,
    )
    imagezoom_enable_kanban = fields.Boolean(
        string='Enable in Kanban',
        default=True,
    )
    imagezoom_allowed_model_ids = fields.Many2many(
        'ir.model',
        string='Allowed Models',
        help='Select the models where image zoom should be active. Leave empty to apply it to all models.',
    )

    @api.constrains('imagezoom_default_zoom', 'imagezoom_max_zoom', 'imagezoom_zoom_step')
    def _check_imagezoom_values(self):
        for rec in self:
            if rec.imagezoom_default_zoom < 1.0:
                raise ValidationError(_('The initial zoom level must be greater than or equal to 1.0.'))
            if rec.imagezoom_max_zoom < rec.imagezoom_default_zoom:
                raise ValidationError(_('The maximum zoom level must be greater than or equal to the initial zoom level.'))
            if rec.imagezoom_zoom_step <= 0.0:
                raise ValidationError(_('The zoom step must be greater than 0.'))

    def _get_allowed_model_names(self):
        return self.imagezoom_allowed_model_ids.mapped('model')

    def _get_allowed_models_from_param(self, params):
        model_names = params.get_param('bknd_imagezoom.allowed_models', '')
        parsed_names = []
        ir_model = self.env['ir.model'].sudo()

        for chunk in (model_names or '').replace('\n', ',').replace(';', ',').split(','):
            token = chunk.strip()
            if not token:
                continue

            if token in parsed_names:
                continue

            if ir_model.search_count([('model', '=', token)]):
                parsed_names.append(token)
                continue

            candidate_parts = token.split('.')
            while len(candidate_parts) > 1:
                candidate_parts.pop()
                candidate = '.'.join(candidate_parts)
                if ir_model.search_count([('model', '=', candidate)]):
                    parsed_names.append(candidate)
                    break

        return ir_model.search([('model', 'in', parsed_names)])

    @api.model
    def get_values(self):
        res = super().get_values()
        params = self.env['ir.config_parameter'].sudo()

        res.update(
            imagezoom_enabled=params.get_param('bknd_imagezoom.enabled', 'True') == 'True',
            imagezoom_default_zoom=float(params.get_param('bknd_imagezoom.default_zoom', '2.0')),
            imagezoom_max_zoom=float(params.get_param('bknd_imagezoom.max_zoom', '5.0')),
            imagezoom_zoom_step=float(params.get_param('bknd_imagezoom.zoom_step', '0.25')),
            imagezoom_enable_pan=params.get_param('bknd_imagezoom.enable_pan', 'True') == 'True',
            imagezoom_enable_form=params.get_param('bknd_imagezoom.enable_form', 'True') == 'True',
            imagezoom_enable_kanban=params.get_param('bknd_imagezoom.enable_kanban', 'True') == 'True',
            imagezoom_allowed_model_ids=self._get_allowed_models_from_param(params),
        )
        return res

    def set_values(self):
        super().set_values()
        params = self.env['ir.config_parameter'].sudo()

        params.set_param('bknd_imagezoom.enabled', str(self.imagezoom_enabled))
        params.set_param('bknd_imagezoom.default_zoom', str(self.imagezoom_default_zoom or 2.0))
        params.set_param('bknd_imagezoom.max_zoom', str(self.imagezoom_max_zoom or 5.0))
        params.set_param('bknd_imagezoom.zoom_step', str(self.imagezoom_zoom_step or 0.25))
        params.set_param('bknd_imagezoom.enable_pan', str(self.imagezoom_enable_pan))
        params.set_param('bknd_imagezoom.enable_form', str(self.imagezoom_enable_form))
        params.set_param('bknd_imagezoom.enable_kanban', str(self.imagezoom_enable_kanban))
        params.set_param('bknd_imagezoom.allowed_models', ','.join(self._get_allowed_model_names()))
