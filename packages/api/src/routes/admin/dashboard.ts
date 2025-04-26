import { Router } from 'express';
import { AdminWidgetsService, WidgetConfig } from '../../services/admin-widgets.service';
import { isAdmin } from '../../middleware/auth.middleware';
import { cacheMiddleware, clearCacheMiddleware } from '../../middleware/cache.middleware';

const router = Router();
const widgetsService = new AdminWidgetsService();

/**
 * @route GET /api/admin/dashboard/config
 * @desc Get dashboard configuration for authenticated admin
 * @access Admin only
 */
router.get(
  '/config',
  isAdmin,
  cacheMiddleware({ prefix: 'admin:dashboard:', ttl: 300 }),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const config = await widgetsService.getDashboardConfig(userId);
      res.json(config);
    } catch (error) {
      console.error('Error fetching dashboard config:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard configuration' });
    }
  }
);

/**
 * @route POST /api/admin/dashboard/config
 * @desc Save dashboard configuration for authenticated admin
 * @access Admin only
 */
router.post(
  '/config',
  isAdmin,
  clearCacheMiddleware(['admin:dashboard:config:*']),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { widgets } = req.body;
      
      if (!Array.isArray(widgets)) {
        return res.status(400).json({ error: 'Invalid widgets data' });
      }
      
      const config = await widgetsService.saveDashboardConfig(userId, widgets);
      res.json(config);
    } catch (error) {
      console.error('Error saving dashboard config:', error);
      res.status(500).json({ error: 'Failed to save dashboard configuration' });
    }
  }
);

/**
 * @route GET /api/admin/dashboard/widgets
 * @desc Get available widget types
 * @access Admin only
 */
router.get(
  '/widgets',
  isAdmin,
  cacheMiddleware({ prefix: 'admin:widgets:', ttl: 3600 }),
  async (req, res) => {
    try {
      const widgets = await widgetsService.getAvailableWidgets();
      res.json(widgets);
    } catch (error) {
      console.error('Error fetching available widgets:', error);
      res.status(500).json({ error: 'Failed to fetch available widgets' });
    }
  }
);

/**
 * @route GET /api/admin/dashboard/widget-data/:type
 * @desc Get data for a specific widget type
 * @access Admin only
 */
router.get(
  '/widget-data/:type',
  isAdmin,
  cacheMiddleware({
    prefix: 'admin:widget-data:',
    ttl: 60, // 1 minute cache for widget data
    keyFn: (req) => `${req.params.type}:${JSON.stringify(req.query)}`
  }),
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { type } = req.params;
      const settings = req.query.settings ? JSON.parse(String(req.query.settings)) : {};
      
      const data = await widgetsService.getWidgetData(userId, type, settings);
      res.json(data);
    } catch (error) {
      console.error(`Error fetching ${req.params.type} widget data:`, error);
      res.status(500).json({ error: `Failed to fetch ${req.params.type} widget data` });
    }
  }
);

export default router;
