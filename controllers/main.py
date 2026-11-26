# -*- coding: utf-8 -*-
# License LGPL-3.0 or later (https://www.gnu.org/licenses/lgpl).

from odoo import http
from odoo.http import request


class BackendImageZoomController(http.Controller):

    @http.route('/bknd_imagezoom/config', type='jsonrpc', auth='user', methods=['POST'], csrf=False)
    def get_image_zoom_config(self):
        params = request.env['ir.config_parameter'].sudo()

        enabled = params.get_param('bknd_imagezoom.enabled', 'True') == 'True'
        default_zoom = float(params.get_param('bknd_imagezoom.default_zoom', '2.0'))
        max_zoom = float(params.get_param('bknd_imagezoom.max_zoom', '5.0'))
        zoom_step = float(params.get_param('bknd_imagezoom.zoom_step', '0.25'))
        enable_pan = params.get_param('bknd_imagezoom.enable_pan', 'True') == 'True'
        enable_form = params.get_param('bknd_imagezoom.enable_form', 'True') == 'True'
        enable_kanban = params.get_param('bknd_imagezoom.enable_kanban', 'True') == 'True'
        allowed_models = params.get_param('bknd_imagezoom.allowed_models', '')
        allowed_model_names = []
        ir_model = request.env['ir.model'].sudo()

        for chunk in allowed_models.replace('\n', ',').replace(';', ',').split(','):
            token = chunk.strip()
            if not token or token in allowed_model_names:
                continue
            if ir_model.search_count([('model', '=', token)]):
                allowed_model_names.append(token)
                continue

            candidate_parts = token.split('.')
            while len(candidate_parts) > 1:
                candidate_parts.pop()
                candidate = '.'.join(candidate_parts)
                if ir_model.search_count([('model', '=', candidate)]):
                    allowed_model_names.append(candidate)
                    break

        if default_zoom < 1.0:
            default_zoom = 1.0
        if max_zoom < default_zoom:
            max_zoom = default_zoom
        if zoom_step <= 0.0:
            zoom_step = 0.25

        return {
            'enabled': enabled,
            'default_zoom': default_zoom,
            'max_zoom': max_zoom,
            'zoom_step': zoom_step,
            'enable_pan': enable_pan,
            'enable_form': enable_form,
            'enable_kanban': enable_kanban,
            'allowed_models': allowed_model_names,
        }
