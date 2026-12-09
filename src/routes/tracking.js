import { Router } from 'express';
import { requireAnyRole } from '../middleware/auth.js';
import { widgetUrl } from '../services/tracking.js';
const router = Router();
router.get('/', requireAnyRole('worker','coordinator'), (req,res) => {
  const url = widgetUrl(process.env.SHYPPY_WIDGET_URL);
  res.json({configured: Boolean(url), url});
});
export default router;
