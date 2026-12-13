import { Router } from 'express';
import {
  listPlayers,
  getPlayerDetails,
  invitePlayer,
  listInvitations,
  updatePlayer,
  changePlayerStatus,
} from '../controllers/playersController.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/', listPlayers);
router.get('/invitations', listInvitations);
router.post('/invite', invitePlayer);
router.get('/:id', getPlayerDetails);
router.put('/:id', updatePlayer);
router.patch('/:id/status', changePlayerStatus);

export default router;
